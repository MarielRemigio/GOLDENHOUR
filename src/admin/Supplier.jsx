import React, { useEffect, useState } from "react";
import "./supplier.css";

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [viewProducts, setViewProducts] = useState(null);
  const [editSupplier, setEditSupplier] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [newProductInput, setNewProductInput] = useState("");

  // CONFIRMATION POPUP
  const [confirmBox, setConfirmBox] = useState({
    show: false,
    action: "",
    onConfirm: null,
  });

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const res = await fetch(
        "http://localhost:5000/api/suppliers"
      );

      const data = await res.json();

      setSuppliers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log(err);
      setSuppliers([]);
    }
  };

  // LIVE VALIDATIONS
  const isNameValid =
    editSupplier?.name &&
    !/\d/.test(editSupplier.name);

  const isEmailValid =
    editSupplier?.email &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      editSupplier.email
    );

  const isContactValid =
    editSupplier?.contact &&
    /^09\d{9}$/.test(editSupplier.contact);

  // TOGGLE STATUS
  const toggleStatus = async (supplier) => {
    const updatedStatus =
      supplier.status === "Active"
        ? "Inactive"
        : "Active";

    setConfirmBox({
      show: true,
      action: "edit",

      onConfirm: async () => {
        try {
          await fetch(
            `http://localhost:5000/api/suppliers/${supplier.id}`,
            {
              method: "PUT",
              headers: {
                "Content-Type":
                  "application/json",
              },
              body: JSON.stringify({
                ...supplier,
                status: updatedStatus,
              }),
            }
          );

          fetchSuppliers();

          setConfirmBox({
            show: false,
            action: "",
            onConfirm: null,
          });
        } catch (err) {
          console.log(err);
        }
      },
    });
  };

  // EDIT
  const handleEditClick = (supplier) => {
    setEditSupplier({
      ...supplier,
      productsList: supplier.productsList || [],
    });

    setIsEditMode(true);
  };

  // ADD PRODUCT
  const addProductToList = () => {
    if (newProductInput.trim() !== "") {
      setEditSupplier({
        ...editSupplier,
        productsList: [
          ...editSupplier.productsList,
          newProductInput.trim(),
        ],
      });

      setNewProductInput("");
    }
  };

  // REMOVE PRODUCT
  const removeProduct = (index) => {
    setConfirmBox({
      show: true,
      action: "delete",

      onConfirm: () => {
        const updatedList =
          editSupplier.productsList.filter(
            (_, i) => i !== index
          );

        setEditSupplier({
          ...editSupplier,
          productsList: updatedList,
        });

        setConfirmBox({
          show: false,
          action: "",
          onConfirm: null,
        });
      },
    });
  };

  // SAVE SUPPLIER
  const saveSupplier = async () => {
    if (!editSupplier.name.trim()) {
      alert("Supplier name is required");
      return;
    }

    if (/\d/.test(editSupplier.name)) {
      alert("Name cannot contain numbers");
      return;
    }

    if (!isEmailValid) {
      alert("Invalid email address");
      return;
    }

    if (!/^09\d{9}$/.test(editSupplier.contact)) {
      alert(
        "Contact number must start with 09 and be exactly 11 digits"
      );
      return;
    }

    setConfirmBox({
      show: true,
      action: isEditMode ? "edit" : "add",

      onConfirm: async () => {
        const finalSupplier = {
          ...editSupplier,
          product:
            editSupplier.productsList.length > 0
              ? editSupplier.productsList[0]
              : "",
        };

        try {
          if (isEditMode) {
            await fetch(
              `http://localhost:5000/api/suppliers/${finalSupplier.id}`,
              {
                method: "PUT",
                headers: {
                  "Content-Type":
                    "application/json",
                },
                body: JSON.stringify(
                  finalSupplier
                ),
              }
            );
          } else {
            await fetch(
              "http://localhost:5000/api/suppliers",
              {
                method: "POST",
                headers: {
                  "Content-Type":
                    "application/json",
                },
                body: JSON.stringify({
  ...finalSupplier,
  status: "Active",
}),
              }
            );
          }

          fetchSuppliers();

          setEditSupplier(null);

          setConfirmBox({
            show: false,
            action: "",
            onConfirm: null,
          });
        } catch (err) {
          console.log(err);
          alert("Failed to save supplier");
        }
      },
    });
  };

  return (
    <div className="supplier-container">

      {/* HEADER */}
      <div className="supplier-header-box">
        <h1>S U P P L I E R</h1>
      </div>

      {/* BODY */}
      <div className="supplier-body">

        {/* ADD BUTTON */}
        <div className="add-btn-bar">
          <button
            className="add-supplier-pill"
            onClick={() => {
              setEditSupplier({
                name: "",
                email: "",
                contact: "09",
                address: "",
                productsList: [],
              });

              setIsEditMode(false);
            }}
          >
            ADD SUPPLIER
          </button>
        </div>

        {/* TABLE */}
        <table className="blueprint-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Fullname</th>
              <th>Email</th>
              <th>Address</th>
              <th>Product</th>
              <th>Contact No.</th>
              <th>Edit</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {Array.isArray(suppliers) &&
              suppliers.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>{s.name}</td>
                  <td>{s.email}</td>
                  <td>{s.address}</td>

                  <td>
                    <button
                      className="view-pill"
                      onClick={() =>
                        setViewProducts(s)
                      }
                    >
                      View
                    </button>
                  </td>

                  <td>{s.contact}</td>

                  <td>
                    <button
                      className="edit-pill-blue"
                      onClick={() =>
                        handleEditClick(s)
                      }
                    >
                      Edit
                    </button>
                  </td>

                  <td>
                    <span
                      className={`status-pill-box ${s.status.toLowerCase()}`}
                      onClick={() =>
                        toggleStatus(s)
                      }
                    >
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* VIEW PRODUCTS */}
      {viewProducts && (
        <div
          className="view-overlay"
          onClick={() => setViewProducts(null)}
        >
          <div
            className="view-card"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <div className="view-card-header">
              <span
                className="view-close-x"
                onClick={() =>
                  setViewProducts(null)
                }
              >
                ✖
              </span>
            </div>

            <div className="view-table-wrapper">
              <table className="mini-ingredients-table">
                <thead>
                  <tr>
                    <th>NAME</th>
                  </tr>
                </thead>

                <tbody>
                  {viewProducts.productsList?.map(
                    (item, index) => (
                      <tr key={index}>
                        <td>{item}</td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {editSupplier && (
        <div className="modal-overlay">
          <div className="brown-cafe-modal">

            <h2 className="cafe-modal-title">
              {isEditMode
                ? "EDIT SUPPLIER"
                : "ADD SUPPLIER"}
            </h2>

            <div className="cafe-form-body">

              {/* NAME */}
              <div className="cafe-input-group">
                <label>Full Name</label>

                <input
                  type="text"
                  placeholder="Enter supplier fullname"
                  className={`name-input ${
                    editSupplier.name &&
                    !isNameValid
                      ? "input-error"
                      : ""
                  }`}
                  value={editSupplier.name}
                  onChange={(e) => {
                    const value =
                      e.target.value.replace(
                        /[0-9]/g,
                        ""
                      );

                    setEditSupplier({
                      ...editSupplier,
                      name: value,
                    });
                  }}
                />

                {editSupplier.name &&
                  !isNameValid && (
                    <small className="error-text">
                      Name cannot contain
                      numbers
                    </small>
                  )}
              </div>

              {/* EMAIL */}
              <div className="cafe-input-group">
                <label>Email Address</label>

                <input
                  type="email"
                  placeholder="example@gmail.com"
                  className={
                    editSupplier.email &&
                    !isEmailValid
                      ? "input-error"
                      : ""
                  }
                  value={editSupplier.email}
                  onChange={(e) =>
                    setEditSupplier({
                      ...editSupplier,
                      email: e.target.value,
                    })
                  }
                />

                {editSupplier.email &&
                  !isEmailValid && (
                    <small className="error-text">
                      Invalid email format
                    </small>
                  )}
              </div>

              {/* CONTACT */}
              <div className="cafe-input-group">
                <label>Contact Number</label>

                <input
                  type="text"
                  maxLength={11}
                  placeholder="09XXXXXXXXX"
                  className={`contact-input ${
                    editSupplier.contact &&
                    !isContactValid
                      ? "input-error"
                      : ""
                  }`}
                  value={editSupplier.contact}
                  onChange={(e) => {
                    let value =
                      e.target.value.replace(
                        /\D/g,
                        ""
                      );

                    if (
                      !value.startsWith("09")
                    ) {
                      if (
                        value.length >= 2
                      ) {
                        value = "09";
                      }
                    }

                    setEditSupplier({
                      ...editSupplier,
                      contact: value,
                    });
                  }}
                />

                {editSupplier.contact &&
                  !isContactValid && (
                    <small className="error-text">
                      Must start with 09
                      and be 11 digits
                    </small>
                  )}
              </div>

              {/* ADDRESS */}
              <div className="cafe-input-group">
                <label>Address</label>

                <input
                  type="text"
                  placeholder="Enter supplier address"
                  value={editSupplier.address}
                  onChange={(e) =>
                    setEditSupplier({
                      ...editSupplier,
                      address:
                        e.target.value,
                    })
                  }
                />
              </div>

              {/* PRODUCTS */}
              <div className="cafe-input-group">
                <label>Product Supply</label>

                <div className="product-input-wrapper">
                  <input
                    type="text"
                    placeholder="Enter product name"
                    value={newProductInput}
                    onChange={(e) =>
                      setNewProductInput(
                        e.target.value
                      )
                    }
                  />

                  <button
                    className="plus-btn"
                    onClick={addProductToList}
                  >
                    +
                  </button>
                </div>

                <div className="tags-container">
                  {editSupplier.productsList
                    ?.length > 0 ? (
                    editSupplier.productsList.map(
                      (p, i) => (
                        <span
                          key={i}
                          className="product-tag"
                        >
                          {p}

                          <b
                            onClick={() =>
                              removeProduct(i)
                            }
                          >
                            ×
                          </b>
                        </span>
                      )
                    )
                  ) : (
                    <div className="empty-tags">
                      No products added yet
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* SAVE BUTTON */}
            <button
              className={`cafe-update-btn ${
                isNameValid &&
                isEmailValid &&
                isContactValid
                  ? "valid"
                  : "invalid"
              }`}
              onClick={saveSupplier}
            >
              {isEditMode
                ? "UPDATE"
                : "ADD"}

              {isNameValid &&
                isEmailValid &&
                isContactValid && (
                  <span className="check-icon">
                    ✓
                  </span>
                )}
            </button>

            {/* CANCEL */}
            <p
              className="cafe-close-link"
              onClick={() =>
                setEditSupplier(null)
              }
            >
              Cancel
            </p>
          </div>
        </div>
      )}

      {/* CONFIRMATION POPUP */}
      {confirmBox.show && (
        <div className="confirm-overlay">
          <div className="confirm-card">

            <h3>
              CONFIRM{" "}
              {confirmBox.action.toUpperCase()}
            </h3>

            <p>
              Are you sure you want to{" "}
              {confirmBox.action} this
              supplier?
            </p>

            <div className="confirm-buttons">

              <button
                className="confirm-yes"
                onClick={() => {
                  confirmBox.onConfirm();
                }}
              >
                YES
              </button>

              <button
                className="confirm-no"
                onClick={() =>
                  setConfirmBox({
                    show: false,
                    action: "",
                    onConfirm: null,
                  })
                }
              >
                CANCEL
              </button>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
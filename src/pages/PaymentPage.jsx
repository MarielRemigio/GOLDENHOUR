import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import PaymentModal from "./PaymentModal";
import { FaArrowLeft, FaReceipt } from "react-icons/fa";

const PaymentPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const bookingData = location.state?.bookingData;

  if (!bookingData) {
    return (
      <div style={{ padding: '50px', textAlign: 'center', color: '#5D4037' }}>
        <h3>No booking data found.</h3>
        <button onClick={() => navigate("/booking")}>Go back to booking</button>
      </div>
    );
  }

  // --- BAGONG LOGIC PARA SA PRESYO ---
  const calculateAmount = () => {
    let basePrice = 0;

    // 1. Alamin muna ang presyo ng bawat Bundle
    switch (bookingData.bundle) {
      case "bundleA":
        basePrice = 290;
        break;
      case "bundleB":
        basePrice = 490;
        break;
      case "bundleC":
        basePrice = 850;
        break;
      default:
        basePrice = 0;
    }

    // 2. I-check ang Payment Type
    // Kung Downpayment, 100 pesos lang ang babayaran ngayon.
    // Kung Full Payment, yung buong basePrice ang babayaran.
    if (bookingData.paymentType === "Downpayment") {
      return 100; // Fixed downpayment fee
    } else {
      return basePrice; // Full amount
    }
  };

  const amountToPay = calculateAmount();

  return (
    <div className="payment-page-container" style={{ 
      padding: '40px 20px', 
      maxWidth: '500px', 
      margin: '40px auto',
      backgroundColor: '#FFFBEB', 
      borderRadius: '20px',
      boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
      fontFamily: "'Poppins', sans-serif"
    }}>
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <h2 style={{ color: '#5D4037', margin: '0', fontSize: '24px', fontWeight: 'bold' }}>FINAL STEP: PAYMENT</h2>
        <p style={{ color: '#8D6E63', fontSize: '14px' }}>Please review your details before paying.</p>
      </div>

      <div className="summary-card" style={{ 
        background: '#FAF3E0', 
        padding: '25px', 
        borderRadius: '15px', 
        marginBottom: '30px',
        border: '1px solid #E0D5C1'
      }}>
        <h3 style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '10px', 
          color: '#5D4037', 
          fontSize: '18px',
          borderBottom: '2px solid #E0D5C1',
          paddingBottom: '10px',
          marginBottom: '15px'
        }}>
          <FaReceipt /> Booking Summary
        </h3>
        
        <div style={{ color: '#5D4037', lineHeight: '1.8' }}>
          <p><strong>Name:</strong> {bookingData.fullname}</p>
          <p><strong>Bundle:</strong> <span style={{ textTransform: 'uppercase' }}>{bookingData.bundle}</span></p>
          <p><strong>Schedule:</strong> {bookingData.date} | {bookingData.time}</p>
          
          {/* Ipinapakita kung Full o Downpayment */}
          <p><strong>Payment Option:</strong> <span style={{ color: '#D4A373', fontWeight: 'bold' }}>{bookingData.paymentType}</span></p>
          
          <div style={{ 
            marginTop: '20px', 
            padding: '15px', 
            background: '#FFF', 
            borderRadius: '10px', 
            textAlign: 'center',
            border: '2px dashed #D7CCC8'
          }}>
            <span style={{ fontSize: '14px', color: '#8D6E63' }}>
              {bookingData.paymentType === "Downpayment" ? "DUE NOW (DOWNPAYMENT):" : "TOTAL AMOUNT DUE:"}
            </span>
            <h2 style={{ fontSize: '32px', color: '#5D4037', margin: '5px 0' }}>₱{amountToPay}.00</h2>
            
            {/* Dagdag na info kung downpayment ang pinili */}
            {bookingData.paymentType === "Downpayment" && (
              <p style={{ fontSize: '11px', color: '#A1887F', margin: '0' }}>
                Remaining balance to be paid at the studio.
              </p>
            )}
          </div>
        </div>
      </div>

      <div style={{ textAlign: 'center' }}>
        <p style={{ marginBottom: '20px', fontSize: '14px', color: '#5D4037' }}>
          By clicking pay, you will be redirected to <strong>GCash via PayMongo</strong>.
        </p>
        
        <PaymentModal 
          amount={amountToPay} 
          userId={bookingData.email} 
          bookingData={{...bookingData, amount: amountToPay}} // Isama ang final amount sa bookingData
          onSuccess={() => navigate("/dashboard")} 
        />
        
        <button 
          onClick={() => navigate(-1)} 
          style={{ 
            marginTop: '25px', 
            background: 'transparent', 
            border: 'none', 
            color: '#A1887F', 
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            width: '100%',
            fontSize: '14px'
          }}
        >
          <FaArrowLeft /> Cancel and Go Back
        </button>
      </div>
    </div>
  );
};

export default PaymentPage;
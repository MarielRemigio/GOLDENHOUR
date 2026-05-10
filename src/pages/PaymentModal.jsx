import React, { useState } from "react";
import axios from "axios";

const PaymentModal = ({ amount, bookingData, onSuccess }) => {
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
  setLoading(true);
  try {
    const response = await axios.post("http://localhost:5000/api/pay", {
      // ✅ Isasama natin ang amount sa loob ng bookingDetails object
      bookingDetails: { 
        ...bookingData, 
        amount: amount 
      }
    });

    if (response.data.success) {
      setTimeout(() => {
        onSuccess(response.data.referenceNumber); 
        setLoading(false);
      }, 2000);
    }
  } catch (error) {
    console.error("Payment Error:", error); // Makikita mo na ang error sa console
    alert("Payment Failed. Check backend console.");
    setLoading(false);
  }
};

  return (
    <button 
      onClick={handlePayment} 
      disabled={loading} 
      className="pill-next-btn"
      style={{ backgroundColor: loading ? '#D7CCC8' : '#5D4037', color: 'white' }}
    >
      {loading ? "PROCESSING..." : `PAY ₱${amount.toFixed(2)}`}
    </button>
  );
};

export default PaymentModal; // Mahalaga: 'export default' para hindi mag-error
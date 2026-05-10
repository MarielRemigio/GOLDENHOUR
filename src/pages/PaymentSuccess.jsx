import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const bookingId = searchParams.get("bookingId");
  
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBooking = async () => {
      try {
        // Kunin ang initial booking data na sinave natin as "Pending"
        const res = await axios.get(`http://localhost:5000/api/booking-details/${bookingId}`);
        const data = res.data;

        // I-calculate ang remaining balance kung Downpayment
        let remainingBalance = 0;
        if (data.paymentType === "Downpayment") {
          // Assuming bundleA = 290, bundleB = 490, bundleC = 850
          let basePrice = 0;
          if (data.bundle === "bundleA") basePrice = 290;
          else if (data.bundle === "bundleB") basePrice = 490;
          else if (data.bundle === "bundleC") basePrice = 850;

          remainingBalance = basePrice - data.amount;
        }

        setBooking({ ...data, remainingBalance });

        // Update status sa DB automatic
        await axios.put(`http://localhost:5000/api/update-payment-status`, {
          bookingId: bookingId,
          status: "Paid",
          referenceNumber: data.referenceNumber || `PAY-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
        });

      } catch (err) {
        console.error("Error fetching booking:", err);
      } finally {
        setLoading(false);
      }
    };

    if (bookingId) fetchBooking();
  }, [bookingId]);

  if (loading) return <div className="loader">Processing your payment...</div>;

  return (
    <div className="payment-summary-box" style={{ background: '#FDF6E3', padding: '30px', borderRadius: '15px' }}>
      <h2 style={{ color: '#5D4037' }}>Booking Confirmed!</h2>
      <p>Thank you for your payment.</p>
      
      <div style={{ borderTop: '1px solid #D7CCC8', marginTop: '20px', paddingTop: '20px', textAlign: 'left' }}>
        <p><b>Name:</b> {booking?.customerName}</p>
        <p><b>Payment Type:</b> {booking?.paymentType}</p>
        <p><b>Paid Amount:</b> ₱{booking?.amount}.00</p>
        {booking?.remainingBalance > 0 && (
          <p><b>Remaining Balance:</b> ₱{booking.remainingBalance}.00</p>
        )}
        
        <div style={{ background: '#FFF', padding: '15px', borderRadius: '10px', marginTop: '10px', border: '1px solid #D7CCC8' }}>
          <p style={{ fontSize: '12px', margin: 0 }}>REFERENCE NUMBER:</p>
          <h3 style={{ color: '#8D6E63', margin: '5px 0' }}>{booking?.referenceNumber}</h3>
        </div>
      </div>

      <button 
        style={{ marginTop: '20px', background: '#3D2B1F', color: '#fff', padding: '10px 20px', borderRadius: '20px', border: 'none', cursor: 'pointer' }}
        onClick={() => navigate("/dashboard")}
      >
        Go to Dashboard
      </button>
    </div>
  );
};

export default PaymentSuccess;
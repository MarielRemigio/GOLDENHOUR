import React from "react";
import "./bundles.css"; 

function Bundles() {
  return (
    <div className="bundle-container">
      <h1>BUNDLES</h1>

      <div className="bundle-cards">
        <div className="bundle-card">
          <h2>Bundle A</h2>
          <p className="price">₱290</p>
          <div className="features">
            <p>15-min photo session</p>
            <p>2 photo prints</p>
            <p>Unlimited digital copies</p>
          </div>
        </div>

        <div className="bundle-card">
          <h2>Bundle B</h2>
          <p className="price">₱490</p>
          <div className="features">
            <p>25-min photo session</p>
            <p>5 photo prints</p>
            <p>Unlimited digital copies</p>
          </div>
        </div>

        <div className="bundle-card">
          <h2>Bundle C</h2>
          <p className="price">₱850</p>
          <div className="features">
            <p>45-min photo session</p>
            <p>8 photo prints</p>
            <p>Unlimited digital copies</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Bundles;
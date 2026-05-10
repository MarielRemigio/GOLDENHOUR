import React from "react";
import { FaFacebook, FaInstagram, FaPhoneAlt } from "react-icons/fa";
import { HiArrowUturnLeft } from "react-icons/hi2";
import "./aboutus.css";

const AboutUs = ({ onBack }) => {
  return (
    <div className="about-page-container">
      <div className="about-main-card">
        <div className="about-scroll-box">
          
          <section className="about-section">
            <h3>Our Story</h3>
            <p>
              We started with a simple idea: why choose between a great cup of coffee and a professional photo session? 
              We've blended the cozy, earthy atmosphere of a neighborhood cafe with a high-end, self-service photo studio. 
              Whether you're here to sip a latte while you work or to capture a milestone with your favorite people, 
              we provide the canvas for your creativity.
            </p>
          </section>

          <section className="about-section">
            <h3>What We Offer</h3>
            <ul className="offer-list">
              <li><strong>The Cafe:</strong> A curated menu of premium coffee and treats, served in an environment that feels like a warm hug. Our "brown and beige" aesthetic isn't just a color palette—it's a mood.</li>
              <li><strong>The Studio:</strong> Professional-grade lighting and minimalist backdrops designed for self-portraits, group shots, and content creation. We make professional photography accessible, fun, and fast.</li>
              <li><strong>The Experience:</strong> From the moment you walk in, you're greeted by the scent of roasted beans and the glow of soft light. We provide the tools; you provide the smile.</li>
            </ul>
          </section>

          <section className="about-section">
            <h3>Our Mission</h3>
            <p>
              To provide a warm, inclusive space where the community can gather to recharge and record. 
              We are committed to high-quality service, aesthetic excellence, and helping you preserve 
              the "Golden Hour" in your life, any time of day. <br />
              <i className="mission-quote">"Capture the glow, savor the moment."</i>
            </p>
          </section>

          <section className="about-section contact-info">
            <div className="info-block">
              <h3>Location:</h3>
              <p>XQ94+RXV, MacArthur Hwy, Sampaloc, Apalit, Pampanga</p>
            </div>
            
            <div className="info-block">
              <h3>Social Media/Contact:</h3>
              <div className="social-links-grid">
                <p><FaFacebook className="social-icon fb" /> Golden Hour Cafe • Studio</p>
                <p><FaInstagram className="social-icon ig" /> Golden Hour Cafe • Studio</p>
                <p><FaPhoneAlt className="social-icon ph" /> 0976 045 9740</p>
              </div>
            </div>
          </section>
        </div>

        {/* Back Arrow Icon para bumalik sa main dashboard */}
        <button className="back-icon-btn" onClick={onBack} title="Go Back">
   <HiArrowUturnLeft />
</button>
      </div>
    </div>
  );
};

export default AboutUs;
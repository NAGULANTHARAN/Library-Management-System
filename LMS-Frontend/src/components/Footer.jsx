import React from 'react';

const Footer = () => {
  return (
    <>
      <div id="down">
        <h3>Stay Connected</h3>
        <a href="https://www.facebook.com/profile.php?id=100085348140505" target="_blank" rel="noreferrer" className="fa fa-facebook"></a>
        <a href="#" className="fa fa-instagram"></a>
        <a href="https://x.com/Nagulantharan" target="_blank" rel="noreferrer" className="fa fa-twitter"></a>

        <h2>Contact Address</h2>
        <a href="#" className="fa fa-home">
          Vill: Mullukkurichi, City: Rasipuram, Dist: Namakkal, PIN Code: 636142
        </a>
        <br />
        <a href="tel:+919360405478" className="fa fa-phone">
          +91-9360405478
        </a>
        <br />
        <a href="mailto:nagulantharan26@gmail.com" className="fa fa-envelope">
          nagulantharan26@gmail.com
        </a>
      </div>
      <div className="footer">
        Developed By : NAGUL._G
      </div>
    </>
  );
};

export default Footer;

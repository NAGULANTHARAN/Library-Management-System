import React from 'react';

const GalleryPage = () => {
  const galleryItems = [
    { img: '/img/gallery/1.webp', title: 'RFID Tagging of Books' },
    { img: '/img/gallery/2.webp', title: 'Self Check Kiosk' },
    { img: '/img/gallery/3.webp', title: 'Anti-Theft Detection' },
    { img: '/img/gallery/4.webp', title: 'Book Drop Box Station' },
    { img: '/img/gallery/5.jpg', title: 'Shelf Management System' },
    { img: '/img/gallery/6.webp', title: 'Self Return of Books' },
  ];

  return (
    <div className="gallery-container">
      <h1 className="gallery-title">Library Management System Gallery</h1>
      <p style={{ color: '#64748b', fontSize: '16px', marginBottom: '30px' }}>
        Discover our innovative library technology, self-service kiosks, and automated RFID cataloging systems.
      </p>

      <div className="gallery-grid">
        {galleryItems.map((item, index) => (
          <div key={index} className="gallery-item">
            <img
              src={item.img}
              alt={item.title}
              className="gallery-img"
              onError={(e) => {
                e.target.src = '/img/1.jpeg';
              }}
            />
            <div className="gallery-caption">{item.title}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default GalleryPage;

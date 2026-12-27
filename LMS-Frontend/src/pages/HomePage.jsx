import React from 'react';
import { Link } from 'react-router-dom';

const HomePage = () => {
  const authorList = [
    { author: 'J.K. Rowling', book: "Harry Potter and the Sorcerer's Stone" },
    { author: 'George Orwell', book: '1984' },
    { author: 'J.R.R. Tolkien', book: 'The Lord of the Rings' },
    { author: 'Agatha Christie', book: 'Murder on the Orient Express' },
    { author: 'Jane Austen', book: 'Pride and Prejudice' },
    { author: 'Mark Twain', book: 'Adventures of Huckleberry Finn' },
    { author: 'F. Scott Fitzgerald', book: 'The Great Gatsby' },
    { author: 'Harper Lee', book: 'To Kill a Mockingbird' },
    { author: 'Ernest Hemingway', book: 'The Old Man and the Sea' },
    { author: 'Gabriel Garcia Marquez', book: 'One Hundred Years of Solitude' },
    { author: 'Leo Tolstoy', book: 'War and Peace' },
    { author: 'Charles Dickens', book: 'A Tale of Two Cities' },
    { author: 'Emily Brontë', book: 'Wuthering Heights' },
    { author: 'Herman Melville', book: 'Moby-Dick' },
    { author: 'Virginia Woolf', book: 'Mrs Dalloway' },
    { author: 'Oscar Wilde', book: 'The Picture of Dorian Gray' },
    { author: 'Franz Kafka', book: 'The Metamorphosis' },
    { author: 'Fyodor Dostoevsky', book: 'Crime and Punishment' },
    { author: 'James Joyce', book: 'Ulysses' },
    { author: 'Mary Shelley', book: 'Frankenstein' },
    { author: 'Haruki Murakami', book: 'Norwegian Wood' },
    { author: 'Gabriel Garcia Marquez', book: 'Love in the Time of Cholera' },
    { author: 'William Faulkner', book: 'The Sound and the Fury' },
    { author: 'Ray Bradbury', book: 'Fahrenheit 451' },
    { author: 'Aldous Huxley', book: 'Brave New World' },
    { author: 'George R.R. Martin', book: 'A Game of Thrones' },
    { author: 'Kurt Vonnegut', book: 'Slaughterhouse-Five' },
    { author: 'J.D. Salinger', book: 'The Catcher in the Rye' },
    { author: 'Albert Camus', book: 'The Stranger' },
    { author: 'Ralph Ellison', book: 'Invisible Man' },
  ];

  const features = [
    { title: 'RFID Tagging', desc: 'Efficiently tag and manage library books with RFID technology.' },
    { title: 'Self Check Kiosk', desc: 'Patrons can easily check out and return books at their convenience.' },
    { title: 'Anti-Theft Detection', desc: 'Advanced security features to prevent unauthorized book removal.' },
    { title: 'Online Catalog', desc: "Search and browse the library's collection from anywhere." },
    { title: 'Digital Catalog', desc: 'Browse, reserve, and renew books online through our digital catalog, accessible from anywhere.' },
    { title: 'Automated Notifications', desc: 'Receive reminders for due dates, overdue books, and available reserved items, ensuring patrons stay informed and engaged.' },
    { title: 'Advanced Search Options', desc: 'Find exactly what you’re looking for with our advanced search functionality, allowing searches by genre, author, publication date, and more.' },
    { title: 'Secure User Accounts', desc: 'Each patron can manage their own account securely, tracking their borrowed items, reading history, and reservations.' },
    { title: 'User-Friendly Interface', desc: 'An intuitive and accessible interface designed to simplify library operations for both staff and patrons.' },
    { title: 'Real-Time Data and Analytics', desc: 'Library staff can access real-time data on circulation, popular titles, and inventory for informed decision-making.' },
  ];

  return (
    <div>
      {/* Welcome Hero */}
      <section className="welcome-hero">
        <div className="welcome-hero-content">
          <h2>Welcome to Our Library</h2>
          <p style={{ fontSize: '18px', marginBottom: '25px' }}>
            Your one-stop solution for managing library resources effectively.
          </p>
          <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
            <a href="#features" className="btn-primary" style={{ padding: '12px 24px', fontSize: '16px' }}>
              Explore Features
            </a>
            <a href="#Author" className="btn-secondary" style={{ padding: '12px 24px', fontSize: '16px' }}>
              Explore Authors
            </a>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" style={{ padding: '50px 20px', maxWidth: '1200px', margin: '0 auto' }}>
        <h2 style={{ textAlign: 'center', fontSize: '32px', color: '#1e293b', marginBottom: '10px' }}>
          Features
        </h2>
        <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '40px' }}>
          Cutting-edge tools designed for modern digital library automation
        </p>

        <div className="features-grid">
          {features.map((feat, index) => (
            <div key={index} className="feature-box">
              <h3>{feat.title}</h3>
              <p style={{ color: '#475569', fontSize: '14px' }}>{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Authors Section */}
      <section id="Author" className="author-section">
        <div style={{ textAlign: 'center', marginBottom: '25px' }}>
          <h2 style={{ fontSize: '28px', color: '#1e293b' }}>Authors & Notable Works</h2>
          <p style={{ color: '#64748b', maxWidth: '600px', margin: '10px auto' }}>
            Passionate storytellers dedicated to exploring the depths of human experience and imagination through compelling narratives.
          </p>
        </div>

        <ul className="author-grid">
          {authorList.map((item, idx) => (
            <li key={idx}>
              <strong>{item.author}</strong> - <em>{item.book}</em>
            </li>
          ))}
        </ul>
      </section>

      {/* About Us Section */}
      <section id="about" style={{ padding: '40px 20px', textAlign: 'center', background: '#e2e8f0', margin: '40px 0 0 0' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '28px', color: '#1e293b', marginBottom: '15px' }}>About Us</h2>
          <p style={{ fontSize: '16px', color: '#475569' }}>
            We are committed to providing the best library experience for our patrons. Our state-of-the-art
            system ensures seamless book discovery, instant issue tracking, fine management, and personalized borrowing history.
          </p>
        </div>
      </section>
    </div>
  );
};

export default HomePage;

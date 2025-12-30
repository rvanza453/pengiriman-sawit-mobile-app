/**
 * Card Component
 * Komponen wrapper untuk membuat card dengan styling yang konsisten
 */
const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-xl shadow-sm border border-gray-100 ${className}`}>
    {children}
  </div>
);

export default Card;


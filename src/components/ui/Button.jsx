/**
 * Button Component
 * Komponen button dengan berbagai variant styling
 */
const Button = ({ 
  children, 
  onClick, 
  variant = "primary", 
  size = "md", 
  className = "", 
  disabled = false 
}) => {
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 active:scale-95",
    secondary: "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 active:scale-95",
    danger: "bg-red-50 text-red-600 hover:bg-red-100 border border-red-100 active:scale-95",
    success: "bg-green-600 text-white hover:bg-green-700 active:scale-95",
  };

  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      className={`${variants[variant]} px-4 py-2 text-sm ${className} rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50`}
    >
      {children}
    </button>
  );
};

export default Button;


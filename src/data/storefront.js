import shirtsImage from "../../recources/1791971456.jpg";
import trousersImage from "../../recources/1791971467.jpg";
import tShirtsImage from "../../recources/1791971481.jpg";
import sneakersImage from "../../recources/1791971588.jpg";
import sweatersImage from "../../recources/1793092360.jpg";
import jacketsImage from "../../recources/1793092379.jpg";

export const products = [
  {
    name: "Wireless Headphones",
    category: "electronics",
    price: 1999,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600",
    alt: "Wireless headphones",
  },
  {
    name: "Smart Watch",
    category: "watches",
    price: 2499,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
    alt: "Smart watch",
  },
  {
    name: "Digital Camera",
    category: "electronics",
    price: 14999,
    image: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600",
    alt: "Digital camera",
  },
  {
    name: "Sports Shoes",
    category: "shoes",
    price: 1799,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
    alt: "Red sports shoe",
  },
];

export const categories = [
  { name: "SHIRTS", image: shirtsImage, alt: "Shirts" },
  { name: "TROUSERS", image: trousersImage, alt: "Trousers" },
  { name: "T-SHIRTS", image: tShirtsImage, alt: "T-shirts" },
  { name: "SNEAKERS", image: sneakersImage, alt: "Sneakers" },
  { name: "SWEATERS", image: sweatersImage, alt: "Sweaters" },
  { name: "JACKETS", image: jacketsImage, alt: "Jackets" },
];

export const categoryFilters = ["all", "electronics", "fashion", "shoes", "watches"];

export const formatPrice = (price) => `₹${price.toLocaleString("en-IN")}`;

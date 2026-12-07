export const products = [
  {
    id: 1,
    name: "Lenovo IdeaPad",
    category: "laptop",
    price: 45000,
    stock: 8,
    ram: "8GB",
  },
  {
    id: 2,
    name: "ASUS Vivobook",
    category: "laptop",
    price: 55000,
    stock: 5,
    ram: "16GB",
  },
  {
    id: 3,
    name: "MacBook Air",
    category: "laptop",
    price: 90000,
    stock: 3,
    ram: "16GB",
  },
  {
    id: 4,
    name: "Dell Inspiron",
    category: "laptop",
    price: 60000,
    stock: 0,
    ram: "16GB",
  },
  {
    id: 5,
    name: "Logitech Mouse",
    category: "accessories",
    price: 1500,
    stock: 20,
  },
  {
    id: 6,
    name: "Mechanical Keyboard",
    category: "accessories",
    price: 3500,
    stock: 12,
  },
];
const norm = (s) => s.trim().toLowerCase();
export const searchProduct = (productName) =>
  products.find((p) => norm(p.name) === norm(productName)) ?? null;
export function filterProducts({ category, maxPrice, minRamGB }) {
  return products.filter(
    (p) =>
      norm(p.category) === norm(category) &&
      (maxPrice === undefined || p.price <= maxPrice) &&
      (minRamGB === undefined || Number.parseInt(p.ram, 10) >= minRamGB),
  );
}
export const checkStock = (productName) => {
  const product = searchProduct(productName);
  return product
    ? { found: true, stock: product.stock, available: product.stock > 0 }
    : { found: false };
};

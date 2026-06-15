import type { Product } from "../../domain/product.js";

const now = "2026-06-14T10:00:00.000Z";

export const PRODUCTS_SEED: readonly Product[] = [
  {
    id: "case-iphone-15",
    name: "Capinha iPhone 15",
    description: "Capinha de silicone premium",
    priceCents: 4990,
    stock: 100,
    category: "cases",
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "case-iphone-14",
    name: "Capinha iPhone 14",
    description: "Capinha de silicone",
    priceCents: 4590,
    stock: 80,
    category: "cases",
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "case-samsung-s24",
    name: "Capinha Galaxy S24",
    description: "Capinha anti-impacto",
    priceCents: 4790,
    stock: 60,
    category: "cases",
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "pelicula-iphone-15",
    name: "Película iPhone 15",
    description: "Película de vidro temperado",
    priceCents: 2990,
    stock: 200,
    category: "screen-protectors",
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "carregador-usb-c",
    name: "Carregador USB-C 20W",
    description: "Carregador rápido USB-C",
    priceCents: 7990,
    stock: 3,
    category: "chargers",
    createdAt: now,
    updatedAt: now,
  },
];

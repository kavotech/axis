// Exports the Axis business data (src/data) as JSON for the static site build.
import fs from "node:fs";
import { CATEGORIES } from "../src/data/categories";
import { ALL_PRODUCTS } from "../src/data/products";
import { SITE, CONTACT_DIRECTORY, LEADERS } from "../src/data/site";
import { INFO_PAGES } from "../src/data/pages";
fs.writeFileSync(new URL("./axis-data.json", import.meta.url), JSON.stringify({ CATEGORIES, PRODUCTS: ALL_PRODUCTS, SITE, CONTACT_DIRECTORY, LEADERS, INFO_PAGES }, null, 1));
console.log("categories", CATEGORIES.length, "products", ALL_PRODUCTS.length, "info pages", INFO_PAGES.length);

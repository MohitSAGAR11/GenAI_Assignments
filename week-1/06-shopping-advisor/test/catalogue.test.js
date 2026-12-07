import test from "node:test";
import assert from "node:assert/strict";
import { searchProduct, filterProducts, checkStock } from "../src/catalogue.js";
test("finds normalized name", () =>
  assert.equal(searchProduct(" macbook air ").price, 90000));
test("unknown product is null", () =>
  assert.equal(searchProduct("Surface"), null));
test("price boundary is inclusive", () =>
  assert.equal(
    filterProducts({ category: "laptop", maxPrice: 60000 }).length,
    3,
  ));
test("filters by RAM", () =>
  assert.equal(filterProducts({ category: "laptop", minRamGB: 16 }).length, 3));
test("zero stock is unavailable", () =>
  assert.equal(checkStock("Dell Inspiron").available, false));

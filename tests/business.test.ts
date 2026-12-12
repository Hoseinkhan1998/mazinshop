import { describe, it, expect } from "vitest";
import { business, missingBusinessValues, type BusinessInfo } from "../config/business";
import { companyPages, shoppingPages } from "../config/sitePages";
import { existsSync } from "node:fs";

const filled: BusinessInfo = {
  ...business,
  mobile: "09120000000",
  landline: "02100000000",
  address: "x",
  postalCode: "1",
  workingHours: "x",
  social: { instagram: "https://example.com", telegram: "", whatsapp: "" },
  shipping: { methods: ["x"], areas: "x", cost: "x", deliveryTime: "x" },
  payment: { methods: ["x"], cashOnDelivery: false },
  enamad: { link: "https://example.com", image: "https://example.com/a.png" },
};

describe("business info", () => {
  it("lists nothing when everything is filled", () => {
    expect(missingBusinessValues(filled)).toEqual([]);
  });

  it("lists an empty value", () => {
    expect(missingBusinessValues({ ...filled, address: "" })).toEqual(["نشانی"]);
  });

  it("has a page file for every footer link", () => {
    for (const { to } of [...shoppingPages, ...companyPages]) expect(existsSync(`pages${to}.vue`), to).toBe(true);
  });
});

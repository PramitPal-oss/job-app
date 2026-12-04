import { Router, type RequestHandler } from "express";
import { citySearchSchema } from "./locations.schema";
import { searchCities } from "./locations.service";

export function locationsRoutes(auth: RequestHandler) {
  return Router().get("/locations/cities", auth, (req, res) => {
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.json({ country: "IN", cities: searchCities(citySearchSchema.parse(req.query).q) });
  });
}

import { Router, type IRouter } from "express";
import {
  GetPackagesResponse,
  GetModulesResponse,
  GetDemoAvailabilityResponse,
  ValidateCouponBody,
  ValidateCouponResponse,
} from "@workspace/api-zod";
import { packages, modules, demoAvailability, coupons } from "../lib/mockData";

const router: IRouter = Router();

router.get("/public/packages", async (_req, res): Promise<void> => {
  res.json(GetPackagesResponse.parse(packages.filter((p) => p.isPubliclyListed)));
});

router.get("/public/modules", async (_req, res): Promise<void> => {
  res.json(GetModulesResponse.parse(modules));
});

router.get("/public/demo-availability", async (_req, res): Promise<void> => {
  res.json(GetDemoAvailabilityResponse.parse(demoAvailability()));
});

router.post("/public/coupons/validate", async (req, res): Promise<void> => {
  const parsed = ValidateCouponBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const code = parsed.data.code.trim().toUpperCase();
  const pct = coupons[code];
  if (pct === undefined) {
    res.json(
      ValidateCouponResponse.parse({
        valid: false,
        discountPercent: 0,
        message: "This coupon code is not valid.",
      }),
    );
    return;
  }
  res.json(
    ValidateCouponResponse.parse({
      valid: true,
      discountPercent: pct,
      message: `Coupon applied — ${pct}% off.`,
    }),
  );
});

export default router;

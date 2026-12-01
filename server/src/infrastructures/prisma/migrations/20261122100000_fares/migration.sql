-- AlterTable
ALTER TABLE "vehicle_type_settings" ADD COLUMN     "base_fare_centavos" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "base_km" DOUBLE PRECISION NOT NULL DEFAULT 4,
ADD COLUMN     "per_km_centavos" INTEGER NOT NULL DEFAULT 0;

-- Seed
UPDATE "vehicle_type_settings" SET "base_fare_centavos" = 1400, "base_km" = 4, "per_km_centavos" = 200 WHERE "vehicle_type" = 'jeepney';
UPDATE "vehicle_type_settings" SET "base_fare_centavos" = 1700, "base_km" = 4, "per_km_centavos" = 240 WHERE "vehicle_type" = 'modern_jeepney';
UPDATE "vehicle_type_settings" SET "base_fare_centavos" = 1500, "base_km" = 5, "per_km_centavos" = 249 WHERE "vehicle_type" = 'bus';
UPDATE "vehicle_type_settings" SET "base_fare_centavos" = 3000, "base_km" = 4, "per_km_centavos" = 260 WHERE "vehicle_type" = 'uv_express';

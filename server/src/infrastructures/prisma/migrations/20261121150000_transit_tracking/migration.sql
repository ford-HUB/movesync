-- CreateEnum
CREATE TYPE "vehicle_status" AS ENUM ('active', 'inactive', 'maintenance');

-- CreateEnum
CREATE TYPE "route_status" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "trip_status" AS ENUM ('active', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "tracking_status" AS ENUM ('live', 'delayed', 'lost');

-- CreateEnum
CREATE TYPE "occupancy_status" AS ENUM ('available', 'nearly_full', 'full');

-- CreateEnum
CREATE TYPE "saved_place_kind" AS ENUM ('home', 'work', 'school', 'other');

-- CreateEnum
CREATE TYPE "plan_status" AS ENUM ('active', 'archived');

-- CreateEnum
CREATE TYPE "subscription_status" AS ENUM ('active', 'cancelled');

-- AlterEnum
ALTER TYPE "document_type" ADD VALUE 'vehicle_photo';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "notification_type" ADD VALUE 'application_approved';
ALTER TYPE "notification_type" ADD VALUE 'application_rejected';
ALTER TYPE "notification_type" ADD VALUE 'corrections_requested';
ALTER TYPE "notification_type" ADD VALUE 'route_assigned';
ALTER TYPE "notification_type" ADD VALUE 'subscription_expiring';
ALTER TYPE "notification_type" ADD VALUE 'vehicle_approaching';
ALTER TYPE "notification_type" ADD VALUE 'trip_delayed';
ALTER TYPE "notification_type" ADD VALUE 'route_updated';
ALTER TYPE "notification_type" ADD VALUE 'new_route';

-- AlterTable
ALTER TABLE "driver_applications" ADD COLUMN     "experience_years" INTEGER,
ADD COLUMN     "remarks" TEXT;

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "metadata" JSONB;

-- CreateTable
CREATE TABLE "vehicles" (
    "id" UUID NOT NULL,
    "driver_id" UUID NOT NULL,
    "application_id" UUID,
    "type" "vehicle_type" NOT NULL,
    "plate_number" TEXT NOT NULL,
    "make" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "year" INTEGER,
    "color" TEXT,
    "capacity" INTEGER NOT NULL,
    "capacity_verified" BOOLEAN NOT NULL DEFAULT false,
    "status" "vehicle_status" NOT NULL DEFAULT 'active',
    "route_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routes" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "vehicle_type" "vehicle_type" NOT NULL,
    "origin" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "direction" TEXT,
    "status" "route_status" NOT NULL DEFAULT 'active',
    "distance_meters" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "path" geometry(LineString, 4326),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "routes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "route_stops" (
    "id" UUID NOT NULL,
    "route_id" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "distance_along_meters" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "route_stops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "route_assignments" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "route_id" UUID NOT NULL,
    "assigned_by_id" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unassigned_at" TIMESTAMPTZ(3),

    CONSTRAINT "route_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trips" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "driver_id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "route_id" UUID NOT NULL,
    "status" "trip_status" NOT NULL DEFAULT 'active',
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ(3),
    "end_reason" TEXT,
    "occupancy" "occupancy_status" NOT NULL DEFAULT 'available',
    "occupancy_count" INTEGER,
    "peak_occupancy" "occupancy_status" NOT NULL DEFAULT 'available',
    "tracking_status" "tracking_status" NOT NULL DEFAULT 'live',
    "off_route" BOOLEAN NOT NULL DEFAULT false,
    "off_route_streak" INTEGER NOT NULL DEFAULT 0,
    "distance_meters" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "last_lat" DOUBLE PRECISION,
    "last_lng" DOUBLE PRECISION,
    "last_accuracy" DOUBLE PRECISION,
    "last_speed" DOUBLE PRECISION,
    "last_heading" DOUBLE PRECISION,
    "last_along_meters" DOUBLE PRECISION,
    "last_offset_meters" DOUBLE PRECISION,
    "avg_speed_mps" DOUBLE PRECISION,
    "next_stop_sequence" INTEGER,
    "last_recorded_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "trips_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "location_pings" (
    "id" BIGSERIAL NOT NULL,
    "trip_id" UUID NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "accuracy" DOUBLE PRECISION,
    "speed" DOUBLE PRECISION,
    "heading" DOUBLE PRECISION,
    "along_meters" DOUBLE PRECISION,
    "offset_meters" DOUBLE PRECISION,
    "recorded_at" TIMESTAMPTZ(3) NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "location_pings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "occupancy_updates" (
    "id" UUID NOT NULL,
    "trip_id" UUID NOT NULL,
    "status" "occupancy_status" NOT NULL,
    "count" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "occupancy_updates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_type_settings" (
    "vehicle_type" "vehicle_type" NOT NULL,
    "max_capacity" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "vehicle_type_settings_pkey" PRIMARY KEY ("vehicle_type")
);

-- CreateTable
CREATE TABLE "saved_places" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "kind" "saved_place_kind" NOT NULL,
    "name" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "saved_places_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_plans" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "price_centavos" INTEGER NOT NULL,
    "period_months" INTEGER NOT NULL DEFAULT 1,
    "vehicle_limit" INTEGER NOT NULL,
    "features" TEXT[],
    "highlighted" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "status" "plan_status" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "driver_subscriptions" (
    "id" UUID NOT NULL,
    "driver_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "status" "subscription_status" NOT NULL DEFAULT 'active',
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "created_by_id" UUID NOT NULL,
    "cancelled_at" TIMESTAMPTZ(3),
    "expiry_warned_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "driver_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_driver_id_key" ON "vehicles"("driver_id");

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_application_id_key" ON "vehicles"("application_id");

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_plate_number_key" ON "vehicles"("plate_number");

-- CreateIndex
CREATE INDEX "vehicles_route_id_idx" ON "vehicles"("route_id");

-- CreateIndex
CREATE INDEX "vehicles_type_status_idx" ON "vehicles"("type", "status");

-- CreateIndex
CREATE INDEX "routes_status_vehicle_type_idx" ON "routes"("status", "vehicle_type");

-- CreateIndex
CREATE UNIQUE INDEX "routes_code_name_key" ON "routes"("code", "name");

-- CreateIndex
CREATE UNIQUE INDEX "route_stops_route_id_sequence_key" ON "route_stops"("route_id", "sequence");

-- CreateIndex
CREATE INDEX "route_assignments_vehicle_id_assigned_at_idx" ON "route_assignments"("vehicle_id", "assigned_at");

-- CreateIndex
CREATE UNIQUE INDEX "trips_number_key" ON "trips"("number");

-- CreateIndex
CREATE INDEX "trips_status_route_id_idx" ON "trips"("status", "route_id");

-- CreateIndex
CREATE INDEX "trips_driver_id_started_at_idx" ON "trips"("driver_id", "started_at");

-- CreateIndex
CREATE INDEX "trips_vehicle_id_started_at_idx" ON "trips"("vehicle_id", "started_at");

-- CreateIndex
CREATE INDEX "trips_started_at_idx" ON "trips"("started_at");

-- CreateIndex
CREATE UNIQUE INDEX "location_pings_trip_id_recorded_at_key" ON "location_pings"("trip_id", "recorded_at");

-- CreateIndex
CREATE INDEX "occupancy_updates_trip_id_created_at_idx" ON "occupancy_updates"("trip_id", "created_at");

-- CreateIndex
CREATE INDEX "saved_places_user_id_idx" ON "saved_places"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plans_name_key" ON "subscription_plans"("name");

-- CreateIndex
CREATE INDEX "driver_subscriptions_driver_id_ends_at_idx" ON "driver_subscriptions"("driver_id", "ends_at");

-- CreateIndex
CREATE INDEX "driver_subscriptions_status_ends_at_idx" ON "driver_subscriptions"("status", "ends_at");

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_driver_id_fkey" FOREIGN KEY ("driver_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "driver_applications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_route_id_fkey" FOREIGN KEY ("route_id") REFERENCES "routes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_route_id_fkey" FOREIGN KEY ("route_id") REFERENCES "routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "route_assignments" ADD CONSTRAINT "route_assignments_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "route_assignments" ADD CONSTRAINT "route_assignments_route_id_fkey" FOREIGN KEY ("route_id") REFERENCES "routes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "route_assignments" ADD CONSTRAINT "route_assignments_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trips" ADD CONSTRAINT "trips_driver_id_fkey" FOREIGN KEY ("driver_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trips" ADD CONSTRAINT "trips_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trips" ADD CONSTRAINT "trips_route_id_fkey" FOREIGN KEY ("route_id") REFERENCES "routes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "location_pings" ADD CONSTRAINT "location_pings_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occupancy_updates" ADD CONSTRAINT "occupancy_updates_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_places" ADD CONSTRAINT "saved_places_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "driver_subscriptions" ADD CONSTRAINT "driver_subscriptions_driver_id_fkey" FOREIGN KEY ("driver_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "driver_subscriptions" ADD CONSTRAINT "driver_subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "driver_subscriptions" ADD CONSTRAINT "driver_subscriptions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- CreateIndex
CREATE INDEX "routes_path_gist" ON "routes" USING GIST ("path");

-- CreateIndex
CREATE UNIQUE INDEX "trips_one_active_per_driver" ON "trips"("driver_id") WHERE "status" = 'active';

-- CreateIndex
CREATE UNIQUE INDEX "trips_one_active_per_vehicle" ON "trips"("vehicle_id") WHERE "status" = 'active';

-- Seed
INSERT INTO "vehicle_type_settings" ("vehicle_type", "max_capacity", "updated_at") VALUES
    ('jeepney', 30, CURRENT_TIMESTAMP),
    ('modern_jeepney', 40, CURRENT_TIMESTAMP),
    ('bus', 70, CURRENT_TIMESTAMP),
    ('uv_express', 18, CURRENT_TIMESTAMP);

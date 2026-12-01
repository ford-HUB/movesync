-- CreateTable
CREATE TABLE "ride_follows" (
    "id" UUID NOT NULL,
    "commuter_id" UUID NOT NULL,
    "trip_id" UUID NOT NULL,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "approaching_notified_at" TIMESTAMPTZ(3),
    "delay_notified_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ride_follows_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ride_follows_commuter_id_key" ON "ride_follows"("commuter_id");

-- CreateIndex
CREATE INDEX "ride_follows_trip_id_idx" ON "ride_follows"("trip_id");

-- AddForeignKey
ALTER TABLE "ride_follows" ADD CONSTRAINT "ride_follows_commuter_id_fkey" FOREIGN KEY ("commuter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ride_follows" ADD CONSTRAINT "ride_follows_trip_id_fkey" FOREIGN KEY ("trip_id") REFERENCES "trips"("id") ON DELETE CASCADE ON UPDATE CASCADE;

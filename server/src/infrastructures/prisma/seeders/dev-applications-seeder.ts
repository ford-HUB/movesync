import { randomUUID } from 'node:crypto';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import type {
    ApplicationEventType,
    ApplicationStatus,
    DocumentStatus,
    DocumentType,
    LicenseType,
    Prisma,
    PrismaClient,
    User,
    VehicleType,
} from '../generated/client';
import {
    DOCUMENT_LABELS,
    MANUAL_CHECK_KEYS,
} from '../../../modules/driver-applications/services/application-rules-service';
import {
    sampleDocumentPdf,
    sampleDocumentSvg,
    samplePortraitSvg,
} from './sample-documents';
import { requireEnv, runSeeder } from './seed-context';

interface SampleApplication {
    fullName: string;
    phone: string;
    birthDate: string;
    gender: 'male' | 'female';
    address: string;
    licenseNumber: string;
    licenseType: LicenseType;
    licenseExpiry: string;
    vehicleType: VehicleType;
    plateNumber: string;
    vehicleMake: string;
    vehicleModel: string;
    vehicleYear: number | null;
    vehicleColor: string;
    passengerCapacity: number;
    preferredRoute: string;
    daysAgo: number;
    status: ApplicationStatus;
    omit?: DocumentType[];
    decisionReason?: string;
    correction?: { type: DocumentType; reason: string };
}

const SAMPLES: SampleApplication[] = [
    {
        fullName: 'Juan Dela Cruz',
        phone: '+639171000001',
        birthDate: '1995-03-15',
        gender: 'male',
        address: 'Pusok, Lapu-Lapu City, Cebu',
        licenseNumber: 'G02-12-345678',
        licenseType: 'professional',
        licenseExpiry: '2029-03-15',
        vehicleType: 'jeepney',
        plateNumber: 'GAB 1234',
        vehicleMake: 'Isuzu',
        vehicleModel: 'NPR',
        vehicleYear: 2019,
        vehicleColor: 'Yellow',
        passengerCapacity: 24,
        preferredRoute: 'Opao – Mandaue',
        daysAgo: 0,
        status: 'pending_review',
    },
    {
        fullName: 'Mark Santos',
        phone: '+639171000002',
        birthDate: '1990-07-02',
        gender: 'male',
        address: 'Banilad, Mandaue City, Cebu',
        licenseNumber: 'G03-15-998877',
        licenseType: 'professional',
        licenseExpiry: '2028-07-02',
        vehicleType: 'jeepney',
        plateNumber: 'HBC 5678',
        vehicleMake: 'Hino',
        vehicleModel: 'Dutro',
        vehicleYear: 2021,
        vehicleColor: 'White',
        passengerCapacity: 22,
        preferredRoute: 'UCLM – Mandaue',
        daysAgo: 2,
        status: 'under_review',
    },
    {
        fullName: 'Rey Alonzo',
        phone: '+639171000003',
        birthDate: '1985-11-21',
        gender: 'male',
        address: 'Paknaan, Mandaue City, Cebu',
        licenseNumber: 'G01-09-123456',
        licenseType: 'professional',
        licenseExpiry: '2027-11-21',
        vehicleType: 'bus',
        plateNumber: 'KAP 9012',
        vehicleMake: 'Hyundai',
        vehicleModel: 'Universe',
        vehicleYear: 2020,
        vehicleColor: 'Blue',
        passengerCapacity: 45,
        preferredRoute: 'Paknaan – Lapu-Lapu',
        daysAgo: 12,
        status: 'approved',
    },
    {
        fullName: 'Maria Clara Reyes',
        phone: '+639171000004',
        birthDate: '1993-01-09',
        gender: 'female',
        address: 'Lawaan, Talisay City, Cebu',
        licenseNumber: 'G04-18-445566',
        licenseType: 'professional',
        licenseExpiry: '2030-01-09',
        vehicleType: 'uv_express',
        plateNumber: 'NBE 4321',
        vehicleMake: 'Toyota',
        vehicleModel: 'Hiace Commuter',
        vehicleYear: 2022,
        vehicleColor: 'Silver',
        passengerCapacity: 14,
        preferredRoute: 'Talisay – Cebu IT Park',
        daysAgo: 1,
        status: 'pending_review',
    },
    {
        fullName: 'Paolo Villanueva',
        phone: '+639171000005',
        birthDate: '1988-05-30',
        gender: 'male',
        address: 'Poblacion, Consolacion, Cebu',
        licenseNumber: 'G05-11-667788',
        licenseType: 'professional',
        licenseExpiry: '2028-05-30',
        vehicleType: 'jeepney',
        plateNumber: 'GAC 7788',
        vehicleMake: 'Isuzu',
        vehicleModel: 'Elf',
        vehicleYear: 2018,
        vehicleColor: 'Green',
        passengerCapacity: 22,
        preferredRoute: 'Consolacion – SM City Cebu',
        daysAgo: 6,
        status: 'correction_requested',
        correction: {
            type: 'nbi_clearance',
            reason: 'The NBI clearance photo is blurry. Upload a clear, uncropped photo.',
        },
    },
    {
        fullName: 'Ana Marie Bacalso',
        phone: '+639171000006',
        birthDate: '1991-09-12',
        gender: 'female',
        address: 'Poblacion, Cordova, Cebu',
        licenseNumber: 'G06-08-112233',
        licenseType: 'non_professional',
        licenseExpiry: '2025-09-12',
        vehicleType: 'uv_express',
        plateNumber: 'NCX 2468',
        vehicleMake: 'Nissan',
        vehicleModel: 'Urvan',
        vehicleYear: 2017,
        vehicleColor: 'White',
        passengerCapacity: 15,
        preferredRoute: 'Cordova – Mactan',
        daysAgo: 9,
        status: 'rejected',
        decisionReason:
            "The driver's license expired on 2025-09-12 and is a non-professional license, which cannot be used for public utility vehicles.",
    },
    {
        fullName: 'Jose Rizalino Tan',
        phone: '+639171000007',
        birthDate: '1979-12-30',
        gender: 'male',
        address: 'Subangdaku, Mandaue City, Cebu',
        licenseNumber: 'G07-02-778899',
        licenseType: 'professional',
        licenseExpiry: '2029-12-30',
        vehicleType: 'jeepney',
        plateNumber: 'GAD 1357',
        vehicleMake: 'Isuzu',
        vehicleModel: 'NPR',
        vehicleYear: 2016,
        vehicleColor: 'Yellow',
        passengerCapacity: 24,
        preferredRoute: 'Opao – Mandaue',
        daysAgo: 3,
        status: 'pending_review',
        omit: ['insurance'],
    },
    {
        fullName: 'Liza Montecillo',
        phone: '+639171000008',
        birthDate: '1987-04-18',
        gender: 'female',
        address: 'Maribago, Lapu-Lapu City, Cebu',
        licenseNumber: 'G08-13-990011',
        licenseType: 'professional',
        licenseExpiry: '2027-04-18',
        vehicleType: 'bus',
        plateNumber: 'KBA 8642',
        vehicleMake: 'Hino',
        vehicleModel: 'RK1J',
        vehicleYear: 2019,
        vehicleColor: 'Red',
        passengerCapacity: 49,
        preferredRoute: 'Pusok – Cebu City',
        daysAgo: 4,
        status: 'pending_review',
    },
    {
        fullName: 'Ramon Abellana',
        phone: '+639171000009',
        birthDate: '1982-08-08',
        gender: 'male',
        address: 'Mabolo, Cebu City, Cebu',
        licenseNumber: 'G09-07-224466',
        licenseType: 'professional',
        licenseExpiry: '2028-08-08',
        vehicleType: 'jeepney',
        plateNumber: 'GAE 9753',
        vehicleMake: 'Isuzu',
        vehicleModel: 'NPR',
        vehicleYear: 2020,
        vehicleColor: 'Orange',
        passengerCapacity: 24,
        preferredRoute: 'Mactan – Maribago',
        daysAgo: 15,
        status: 'approved',
    },
    {
        fullName: 'Kristine Ybanez',
        phone: '+639171000010',
        birthDate: '1996-02-27',
        gender: 'female',
        address: 'Tabunok, Talisay City, Cebu',
        licenseNumber: 'G10-19-335577',
        licenseType: 'professional',
        licenseExpiry: '2026-12-05',
        vehicleType: 'uv_express',
        plateNumber: 'NDA 1122',
        vehicleMake: 'Toyota',
        vehicleModel: 'Hiace Commuter',
        vehicleYear: 2021,
        vehicleColor: 'Gray',
        passengerCapacity: 14,
        preferredRoute: 'Talisay – Cebu City',
        daysAgo: 0,
        status: 'pending_review',
    },
    {
        fullName: 'Noel Cabahug',
        phone: '+639171000011',
        birthDate: '1984-06-14',
        gender: 'male',
        address: 'Pitogo, Consolacion, Cebu',
        licenseNumber: 'G11-05-446688',
        licenseType: 'professional',
        licenseExpiry: '2029-06-14',
        vehicleType: 'jeepney',
        plateNumber: 'GAF 3344',
        vehicleMake: 'Isuzu',
        vehicleModel: 'Elf',
        vehicleYear: 2017,
        vehicleColor: 'Blue',
        passengerCapacity: 22,
        preferredRoute: 'Consolacion – Mandaue',
        daysAgo: 5,
        status: 'under_review',
    },
    {
        fullName: 'Grace Lim',
        phone: '+639171000012',
        birthDate: '1992-10-03',
        gender: 'female',
        address: 'Gabi, Cordova, Cebu',
        licenseNumber: 'G12-16-557799',
        licenseType: 'professional',
        licenseExpiry: '2030-10-03',
        vehicleType: 'bus',
        plateNumber: 'KCB 5566',
        vehicleMake: 'King Long',
        vehicleModel: 'XMQ6127',
        vehicleYear: 2023,
        vehicleColor: 'White',
        passengerCapacity: 51,
        preferredRoute: 'Cordova – Cebu City',
        daysAgo: 7,
        status: 'pending_review',
    },
];

const DOCUMENT_ORDER: DocumentType[] = [
    'profile_photo',
    'drivers_license_front',
    'drivers_license_back',
    'nbi_clearance',
    'or_cr',
    'ltfrb_franchise',
    'insurance',
];

const HOUR_MS = 60 * 60 * 1000;

interface SeedEvent {
    type: ApplicationEventType;
    message: string;
    actorId: string | null;
    createdAt: Date;
}

function documentFile(
    sample: SampleApplication,
    type: DocumentType,
): { body: Buffer; mimeType: string; extension: string } {
    if (type === 'profile_photo') {
        const initials = sample.fullName
            .split(' ')
            .map((part) => part[0])
            .slice(0, 2)
            .join('');
        return {
            body: samplePortraitSvg(initials),
            mimeType: 'image/svg+xml',
            extension: 'svg',
        };
    }

    const lines = [
        `Name: ${sample.fullName}`,
        `Address: ${sample.address}`,
        ...(type.startsWith('drivers_license')
            ? [
                  `License No.: ${sample.licenseNumber}`,
                  `Classification: ${sample.licenseType === 'professional' ? 'Professional' : 'Non-professional'}`,
                  `Expires: ${sample.licenseExpiry}`,
              ]
            : [
                  `Plate No.: ${sample.plateNumber}`,
                  `Vehicle: ${sample.vehicleMake} ${sample.vehicleModel} (${sample.passengerCapacity} seats)`,
              ]),
    ];

    if (type === 'insurance') {
        return {
            body: sampleDocumentPdf(DOCUMENT_LABELS[type], lines),
            mimeType: 'application/pdf',
            extension: 'pdf',
        };
    }
    return {
        body: sampleDocumentSvg(DOCUMENT_LABELS[type], lines),
        mimeType: 'image/svg+xml',
        extension: 'svg',
    };
}

function documentStatus(
    sample: SampleApplication,
    type: DocumentType,
): DocumentStatus {
    if (sample.status === 'approved') return 'verified';
    if (sample.correction?.type === type) return 'correction_required';
    if (
        sample.status === 'under_review' ||
        sample.status === 'correction_requested'
    ) {
        return type.startsWith('drivers_license')
            ? 'verified'
            : 'pending_verification';
    }
    if (sample.status === 'rejected' && type.startsWith('drivers_license')) {
        return 'invalid';
    }
    return 'pending_verification';
}

async function seedApplication(
    prisma: PrismaClient,
    s3: S3Client,
    bucket: string,
    admin: User,
    sample: SampleApplication,
    index: number,
): Promise<boolean> {
    const clerkUserId = `seed_driver_${String(index + 1).padStart(2, '0')}`;
    if (await prisma.user.findUnique({ where: { clerkUserId } })) {
        return false;
    }

    const applicationId = randomUUID();
    const submittedAt = new Date(
        Date.now() - sample.daysAgo * 24 * HOUR_MS - (index + 1) * HOUR_MS,
    );
    const at = (hours: number) =>
        new Date(submittedAt.getTime() + hours * HOUR_MS);
    const reviewed = sample.status !== 'pending_review';
    const decided =
        sample.status === 'approved' || sample.status === 'rejected';

    const types = DOCUMENT_ORDER.filter((type) => !sample.omit?.includes(type));
    const documents: (Prisma.ApplicationDocumentUncheckedCreateWithoutApplicationInput & {
        type: DocumentType;
        status: DocumentStatus;
    })[] = [];
    for (const type of types) {
        const file = documentFile(sample, type);
        const storageKey = `seed/driver-applications/${applicationId}/${type}.${file.extension}`;
        await s3.send(
            new PutObjectCommand({
                Bucket: bucket,
                Key: storageKey,
                Body: file.body,
                ContentType: file.mimeType,
            }),
        );
        const status = documentStatus(sample, type);
        const isReviewed = status !== 'pending_verification';
        documents.push({
            type,
            storageKey,
            fileName: `${type.replace(/_/g, '-')}.${file.extension}`,
            mimeType: file.mimeType,
            sizeBytes: file.body.byteLength,
            status,
            statusReason:
                status === 'correction_required'
                    ? sample.correction!.reason
                    : status === 'invalid'
                      ? 'License is expired'
                      : null,
            reviewedById: isReviewed ? admin.id : null,
            reviewedAt: isReviewed ? at(2) : null,
            uploadedAt: submittedAt,
        });
    }

    const events: SeedEvent[] = [
        {
            type: 'submitted',
            message: 'Submitted the application',
            actorId: null,
            createdAt: submittedAt,
        },
    ];
    if (reviewed) {
        events.push({
            type: 'review_started',
            message: 'Started reviewing the application',
            actorId: admin.id,
            createdAt: at(1),
        });
        for (const document of documents) {
            if (document.status === 'verified') {
                events.push({
                    type: 'document_verified',
                    message: `Verified ${DOCUMENT_LABELS[document.type]}`,
                    actorId: admin.id,
                    createdAt: at(2),
                });
            }
            if (document.status === 'invalid') {
                events.push({
                    type: 'document_invalidated',
                    message: `Marked invalid ${DOCUMENT_LABELS[document.type]}: ${document.statusReason}`,
                    actorId: admin.id,
                    createdAt: at(2),
                });
            }
        }
    }
    if (sample.status === 'correction_requested' && sample.correction) {
        events.push({
            type: 'corrections_requested',
            message: `Requested corrections: ${DOCUMENT_LABELS[sample.correction.type]}`,
            actorId: admin.id,
            createdAt: at(3),
        });
    }
    if (sample.status === 'approved') {
        events.push({
            type: 'approved',
            message: 'Approved the application',
            actorId: admin.id,
            createdAt: at(4),
        });
    }
    if (sample.status === 'rejected') {
        events.push({
            type: 'rejected',
            message: `Rejected the application: ${sample.decisionReason}`,
            actorId: admin.id,
            createdAt: at(4),
        });
    }

    const manualChecks =
        sample.status === 'approved'
            ? MANUAL_CHECK_KEYS
            : sample.status === 'under_review'
              ? ['identity_consistent', 'license_readable']
              : [];

    await prisma.$transaction(async (tx) => {
        const driver = await tx.user.create({
            data: {
                clerkUserId,
                role: 'driver',
                fullName: sample.fullName,
                email: `driver${String(index + 1).padStart(2, '0')}@example.com`,
                phone: sample.phone,
                birthDate: new Date(`${sample.birthDate}T00:00:00.000Z`),
                gender: sample.gender,
            },
        });

        await tx.driverApplication.create({
            data: {
                id: applicationId,
                driverId: driver.id,
                status: sample.status,
                address: sample.address,
                licenseNumber: sample.licenseNumber,
                licenseType: sample.licenseType,
                licenseExpiry: new Date(
                    `${sample.licenseExpiry}T00:00:00.000Z`,
                ),
                vehicleType: sample.vehicleType,
                plateNumber: sample.plateNumber,
                vehicleMake: sample.vehicleMake,
                vehicleModel: sample.vehicleModel,
                vehicleYear: sample.vehicleYear,
                vehicleColor: sample.vehicleColor,
                passengerCapacity: sample.passengerCapacity,
                preferredRoute: sample.preferredRoute,
                submittedAt,
                reviewStartedAt: reviewed ? at(1) : null,
                decidedAt: decided ? at(4) : null,
                decidedById: decided ? admin.id : null,
                decisionReason: sample.decisionReason ?? null,
                documents: { create: documents },
                checks: {
                    create: manualChecks.map((key) => ({
                        key,
                        checked: true,
                        updatedById: admin.id,
                    })),
                },
                corrections: sample.correction
                    ? {
                          create: {
                              targetType: 'document',
                              target: sample.correction.type,
                              reason: sample.correction.reason,
                              requestedById: admin.id,
                              requestedAt: at(3),
                          },
                      }
                    : undefined,
            },
        });

        await tx.applicationEvent.createMany({
            data: events.map((event) => ({ ...event, applicationId })),
        });
    });
    return true;
}

void runSeeder('seed:dev-applications', async (prisma) => {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('Refusing to seed sample applications in production.');
    }

    const admin = await prisma.user.findFirst({
        where: { role: 'admin', status: 'active' },
        orderBy: { createdAt: 'asc' },
    });
    if (!admin) {
        throw new Error('No administrator found. Run pnpm seed:admin first.');
    }

    const bucket = requireEnv('S3_BUCKET');
    const s3 = new S3Client({
        endpoint: requireEnv('AWS_ENDPOINT_URL_S3'),
        region: requireEnv('AWS_REGION'),
        credentials: {
            accessKeyId: requireEnv('AWS_ACCESS_KEY_ID'),
            secretAccessKey: requireEnv('AWS_SECRET_ACCESS_KEY'),
        },
        forcePathStyle: true,
    });

    let created = 0;
    for (const [index, sample] of SAMPLES.entries()) {
        if (await seedApplication(prisma, s3, bucket, admin, sample, index)) {
            created += 1;
        }
    }
    console.log(
        `[seed:dev-applications] Created ${created} sample application(s); ${SAMPLES.length - created} already existed.`,
    );
});

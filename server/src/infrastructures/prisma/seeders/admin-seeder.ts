import { createClerkClient } from '@clerk/backend';
import { requireEnv, runSeeder } from './seed-context';

void runSeeder('seed:admin', async (prisma) => {
    const email = requireEnv('MOVESYNC_ADMINISTRATOR_EMAIL').toLowerCase();
    const fullName =
        process.env.MOVESYNC_ADMINISTRATOR_NAME?.trim() || 'MoveSync Administrator';
    const clerk = createClerkClient({
        secretKey: requireEnv('CLERK_SECRET_KEY'),
    });

    const { data: matches } = await clerk.users.getUserList({
        emailAddress: [email],
    });
    let clerkUser = matches[0];

    if (clerkUser) {
        console.log(
            `[seed:admin] Clerk user for ${email} already exists; its password is left unchanged.`,
        );
    } else {
        const [firstName, ...rest] = fullName.split(' ');
        clerkUser = await clerk.users.createUser({
            emailAddress: [email],
            username:
                process.env.MOVESYNC_ADMINISTRATOR_USERNAME?.trim() ||
                email
                    .split('@')[0]
                    .replace(/[^a-z0-9_-]/g, '_')
                    .slice(0, 64)
                    .padEnd(4, '_'),
            password: requireEnv('MOVESYNC_ADMINISTRATOR_PASSWORD'),
            skipPasswordChecks: true,
            firstName,
            lastName: rest.join(' ') || undefined,
        });
        console.log(`[seed:admin] Created Clerk user for ${email}.`);
    }

    const existing = await prisma.user.findUnique({
        where: { clerkUserId: clerkUser.id },
    });
    if (existing) {
        if (existing.role !== 'admin') {
            throw new Error(
                `${email} is already registered as a ${existing.role}. Refusing to promote an existing account to admin.`,
            );
        }
        console.log(`[seed:admin] ${email} is already an administrator.`);
        return;
    }

    const emailOwner = await prisma.user.findUnique({ where: { email } });
    if (emailOwner) {
        throw new Error(
            `${email} belongs to another local user. Resolve the conflict before seeding.`,
        );
    }

    await prisma.user.create({
        data: {
            clerkUserId: clerkUser.id,
            role: 'admin',
            status: 'active',
            fullName,
            email,
        },
    });
    console.log(`[seed:admin] Provisioned ${email} as an administrator.`);
});

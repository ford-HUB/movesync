import { UsersService } from '../../users/services/users-service';
import { NotificationsRepository } from '../repositories/notifications-repository';
import { NotificationsService } from './notifications-service';

describe('NotificationsService.notifyAdmins', () => {
    const notification = {
        type: 'application_submitted' as const,
        title: 'New driver application',
        body: 'Juan Dela Cruz submitted APP-000001',
        applicationId: 'a3c5e7f9-0000-4000-8000-000000000001',
    };

    it('creates one notification per active admin', async () => {
        const createForRecipients = jest.fn().mockResolvedValue(undefined);
        const service = new NotificationsService(
            { createForRecipients } as unknown as NotificationsRepository,
            {
                findActiveAdminIds: jest.fn().mockResolvedValue(['a1', 'a2']),
            } as unknown as UsersService,
        );

        await service.notifyAdmins(notification);

        expect(createForRecipients).toHaveBeenCalledWith(
            ['a1', 'a2'],
            notification,
        );
    });

    it('never fails the caller when notifications cannot be stored', async () => {
        const service = new NotificationsService(
            {
                createForRecipients: jest
                    .fn()
                    .mockRejectedValue(new Error('connection reset')),
            } as unknown as NotificationsRepository,
            {
                findActiveAdminIds: jest.fn().mockResolvedValue(['a1']),
            } as unknown as UsersService,
        );
        jest.spyOn(service['logger'], 'error').mockImplementation(() => {});

        await expect(
            service.notifyAdmins(notification),
        ).resolves.toBeUndefined();
    });
});

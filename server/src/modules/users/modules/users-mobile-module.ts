import { Module } from '@nestjs/common';
import { UsersMobileController } from '../controllers/users-mobile-controller';
import { UsersRepository } from '../repositories/users-repository';
import { UserAvatarService } from '../services/user-avatar-service';
import { UsersMobileService } from '../services/users-mobile-service';

@Module({
    controllers: [UsersMobileController],
    providers: [UsersMobileService, UsersRepository, UserAvatarService],
})
export class UsersMobileModule {}

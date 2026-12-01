import { Module } from '@nestjs/common';
import { UsersAdminController } from '../controllers/users-admin-controller';
import { UsersRepository } from '../repositories/users-repository';
import { UsersService } from '../services/users-service';

@Module({
    controllers: [UsersAdminController],
    providers: [UsersService, UsersRepository],
})
export class UsersAdminModule {}

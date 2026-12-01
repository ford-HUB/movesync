import { Module } from '@nestjs/common';
import { UsersRepository } from '../repositories/users-repository';
import { UsersService } from '../services/users-service';
import { UsersAdminModule } from './users-admin-module';
import { UsersMobileModule } from './users-mobile-module';

@Module({
    imports: [UsersMobileModule, UsersAdminModule],
    providers: [UsersService, UsersRepository],
    exports: [UsersService],
})
export class UsersModule {}

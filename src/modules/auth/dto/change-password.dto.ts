import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @MinLength(1, { message: 'Enter your current password' })
  @MaxLength(72)
  currentPassword: string;

  @IsString()
  @MinLength(8, { message: 'New password must be at least 8 characters' })
  @MaxLength(72, { message: 'New password must be at most 72 characters' })
  @Matches(/[A-Za-z]/, { message: 'New password must contain a letter' })
  @Matches(/\d/, { message: 'New password must contain a number' })
  newPassword: string;
}

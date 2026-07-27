import { IsOptional, IsString, IsDateString, IsArray, MaxLength, ArrayMaxSize, registerDecorator, ValidationOptions } from 'class-validator';
import { Transform } from 'class-transformer';

// Custom validator: allowlist http/https only, reject control chars
function IsSafeUrl(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isSafeUrl',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string') return false;
          // Reject control characters (0x00–0x1F, 0x7F)
          if (/[\x00-\x1f\x7f]/.test(value)) return false;
          const trimmed = value.trim();
          try {
            const url = new URL(trimmed);
            return url.protocol === 'https:' || url.protocol === 'http:';
          } catch {
            return false;
          }
        },
        defaultMessage() {
          return 'long_url must be a valid http or https URL with no control characters';
        },
      },
    });
  };
}

export class CreateLinkDto {
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsSafeUrl({ message: 'long_url must be a valid http or https URL' })
  long_url: string;

  @IsOptional()
  @IsDateString()
  expires_at?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  @ArrayMaxSize(10)
  tags?: string[];
}

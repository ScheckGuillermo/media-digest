import 'reflect-metadata';
import { validate, createValidator, SharedEnvironmentVariables } from './env.validation';
import { IsNotEmpty, IsString } from 'class-validator';

describe('shared env validation', () => {
  const requiredVars = {
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  };

  it('should pass with only required variables (defaults apply)', () => {
    const result = validate(requiredVars);

    expect(result.DATABASE_URL).toBe(requiredVars.DATABASE_URL);
    expect(result.STORAGE_PATH).toBe('../uploads');
    expect(result.REDIS_HOST).toBe('localhost');
    expect(result.REDIS_PORT).toBe(6379);
  });

  it('should pass with all variables set', () => {
    const result = validate({
      ...requiredVars,
      STORAGE_PATH: '/data/uploads',
      REDIS_HOST: 'redis-server',
      REDIS_PORT: '6380',
    });

    expect(result.STORAGE_PATH).toBe('/data/uploads');
    expect(result.REDIS_HOST).toBe('redis-server');
    expect(result.REDIS_PORT).toBe(6380);
  });

  it('should fail if DATABASE_URL is missing', () => {
    expect(() => validate({})).toThrow('Environment validation failed');
  });

  it('should fail if DATABASE_URL is empty', () => {
    expect(() => validate({ DATABASE_URL: '' })).toThrow(
      'Environment validation failed',
    );
  });

  it('should fail if REDIS_PORT is not numeric', () => {
    expect(() => validate({ ...requiredVars, REDIS_PORT: 'abc' })).toThrow(
      'Environment validation failed',
    );
  });
});

describe('createValidator', () => {
  class ExtendedVars extends SharedEnvironmentVariables {
    @IsString()
    @IsNotEmpty()
    CUSTOM_VAR!: string;
  }

  const extendedValidate = createValidator(ExtendedVars);

  it('should validate extended classes with both shared and custom fields', () => {
    const result = extendedValidate({
      DATABASE_URL: 'postgresql://localhost/db',
      CUSTOM_VAR: 'value',
    });

    expect(result.DATABASE_URL).toBe('postgresql://localhost/db');
    expect(result.CUSTOM_VAR).toBe('value');
  });

  it('should fail if custom required field is missing', () => {
    expect(() =>
      extendedValidate({ DATABASE_URL: 'postgresql://localhost/db' }),
    ).toThrow('Environment validation failed');
  });

  it('should fail if shared required field is missing', () => {
    expect(() => extendedValidate({ CUSTOM_VAR: 'value' })).toThrow(
      'Environment validation failed',
    );
  });
});

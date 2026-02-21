import { of, lastValueFrom } from 'rxjs';
import { CallHandler, ExecutionContext } from '@nestjs/common';
import { TransformInterceptor } from './transform.interceptor';

describe('TransformInterceptor', () => {
  let interceptor: TransformInterceptor<unknown>;
  const mockContext = {} as ExecutionContext;

  beforeEach(() => {
    interceptor = new TransformInterceptor();
  });

  it('should wrap an object in { data }', async () => {
    const handler: CallHandler = { handle: () => of({ id: 1 }) };

    const result = await lastValueFrom(interceptor.intercept(mockContext, handler));

    expect(result).toEqual({ data: { id: 1 } });
  });

  it('should wrap null in { data: null }', async () => {
    const handler: CallHandler = { handle: () => of(null) };

    const result = await lastValueFrom(interceptor.intercept(mockContext, handler));

    expect(result).toEqual({ data: null });
  });

  it('should wrap an array in { data: [...] }', async () => {
    const handler: CallHandler = { handle: () => of([1, 2, 3]) };

    const result = await lastValueFrom(interceptor.intercept(mockContext, handler));

    expect(result).toEqual({ data: [1, 2, 3] });
  });
});

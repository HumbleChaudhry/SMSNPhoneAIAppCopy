/**
 * Utility function to retry API calls with exponential backoff
 * This is useful for handling temporary network issues or rate limiting
 */
export function retryWithBackoff<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  options: {
    maxRetries?: number;
    initialDelay?: number;
    factor?: number;
    shouldRetry?: (error: any) => boolean;
  } = {}
): T {
  const {
    maxRetries = 3,
    initialDelay = 500,
    factor = 2,
    shouldRetry = () => true,
  } = options;

  const execute = async (...args: Parameters<T>): Promise<ReturnType<T>> => {
    let lastError: any;
    let delay = initialDelay;

    for (let retryCount = 0; retryCount <= maxRetries; retryCount++) {
      try {
        return await fn(...args);
      } catch (error) {
        lastError = error;

        if (retryCount >= maxRetries || !shouldRetry(error)) {
          break;
        }

        // Wait for the specified delay before retrying
        await new Promise((resolve) => setTimeout(resolve, delay));

        // Increase the delay using exponential backoff
        delay *= factor;
      }
    }

    throw lastError;
  };

  return execute as T;
}

/**
 * Helper to properly handle Supabase errors
 */
export function handleApiError(error: any, source: string = 'API') {
  const errorMessage = error?.message || error?.error_description || error?.error || String(error);
  console.error(`${source} Error:`, errorMessage, error);
  
  // Return a standardized error object
  return {
    message: errorMessage,
    status: error?.status || 500,
    source,
    timestamp: new Date().toISOString(),
    originalError: error
  };
}

/**
 * Standard timeout function for API calls
 */
export function timeoutPromise<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error(`Request timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    promise
      .then((result) => {
        clearTimeout(timeoutId);
        resolve(result);
      })
      .catch((error) => {
        clearTimeout(timeoutId);
        reject(error);
      });
  });
} 
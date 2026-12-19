import axios from 'axios';

// The only place that knows about Axios and the API response format.
export const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 15_000,
});

// Unwraps { success, data } and turns every failure into an Error with a readable message.
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const apiError = error.response?.data?.error;
    const fallback = 'Could not reach the server. Check that the backend is running.';
    return Promise.reject(
      Object.assign(new Error(apiError?.message ?? fallback), {
        status: error.response?.status,
        code: apiError?.code,
        details: apiError?.details,
      }),
    );
  },
);

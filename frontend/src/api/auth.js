import api from "./axios";

// Register a new business
export const registerUser = async (userData) => {
  const response = await api.post(
    "/api/auth/register",
    userData
  );

  return response.data;
};

// Login an existing business
export const loginUser = async (loginData) => {
  const response = await api.post(
    "/api/auth/login",
    loginData
  );

  return response.data;
};

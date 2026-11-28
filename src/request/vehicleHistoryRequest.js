import axios from 'axios';

const apiUrl = import.meta.env.VITE_API_URL;

export const searchAdminVehicles = async (filter) => {
  try {
    const { data } = await axios.post(`${apiUrl}/api/admin/vehicles/search`, filter, {
      withCredentials: true,
    });
    return data;
  } catch (error) {
    if (error.response?.status === 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const getAdminVehicleHistoryByPlate = async (plate) => {
  try {
    const { data } = await axios.get(
      `${apiUrl}/api/admin/vehicles/history/${encodeURIComponent(plate.trim())}`,
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status === 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const addAdminVehicleNote = async (vehicleId, payload) => {
  try {
    const { data } = await axios.post(
      `${apiUrl}/api/admin/vehicles/${vehicleId}/notes`,
      payload,
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status === 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

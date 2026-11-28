import axios from 'axios';

const apiUrl = import.meta.env.VITE_API_URL;

export const getAdminMechanicsList = async () => {
  try {
    const { data } = await axios.get(`${apiUrl}/api/admin/mechanic-quotes/mechanics`, {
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

export const searchAdminMechanicQuotes = async (filter) => {
  try {
    const { data } = await axios.post(
      `${apiUrl}/api/admin/mechanic-quotes/search`,
      filter,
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

export const getAdminMechanicQuoteById = async (id) => {
  try {
    const { data } = await axios.get(`${apiUrl}/api/admin/mechanic-quotes/${id}`, {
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

export const downloadAdminMechanicQuotePdf = async (id, fileName = `presupuesto-${id}.pdf`) => {
  try {
    const response = await axios.get(`${apiUrl}/api/admin/mechanic-quotes/${id}/pdf`, {
      withCredentials: true,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    if (error.response?.status === 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

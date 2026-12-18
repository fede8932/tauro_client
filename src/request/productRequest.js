import axios from 'axios';
const apiUrl = import.meta.env.VITE_API_URL;

let cancelTokenSource = null;
let searchCancelTokenSource = null;

export const createProduct = async (productData) => {
  try {
    // Crear un objeto FormData para enviar los datos del producto y las imágenes
    const formData = new FormData();
    // Agregar los datos del producto
    formData.append('article', productData.code);
    formData.append('description', productData.name);
    formData.append('price', productData.listPrice);
    if (productData.rentabilidad !== undefined && productData.rentabilidad !== null && productData.rentabilidad !== '') {
      formData.append('rentabilidad', productData.rentabilidad);
    }

    // Agregar las imágenes al FormData
    if (productData.images && productData.images.length > 0) {
      productData.images.forEach((file, index) => {
        formData.append(`images`, file);
      });
    }

    // Enviar la solicitud POST con los datos del producto y las imágenes
    const locationParam = productData.location ? encodeURIComponent(productData.location) : '';
    const brandParam = productData.brandId ?? '';
    const supplierParam = productData.supplierName ?? '';
    await axios.post(
      `${apiUrl}/api/productos?brandId=${brandParam}&supplierId=${supplierParam}&location=${locationParam}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        withCredentials: true,
      }
    );
    return 'Registrado';
  } catch (error) {
    if (error.response?.status == 401) {
      // console.log(error);
      window.location.href = '/';
    }
    throw error;
  }
};

export const addProductsFile = async (sendData) => {
  try {
    const { file, check } = sendData;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('check', JSON.stringify(check));
    const { data } = await axios.post(
      `${apiUrl}/api/productos/file`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        withCredentials: true,
      }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const searchProduct = async (productData) => {
  try {
    const products = await axios.get(
      `${apiUrl}/api/productos/search?data=${productData.dataSearch}&supplierId=${productData.supplierId}`,
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const deleteProductImage = async (imageId) => {
  const { data } = await axios.delete(
    `${apiUrl}/api/productos/images/${imageId}`,
    { withCredentials: true }
  );
  return data;
};

export const downloadProductImage = async (imageId) => {
  const response = await axios.get(
    `${apiUrl}/api/productos/images/${imageId}/download`,
    {
      responseType: 'blob',
      withCredentials: true,
      params: { t: Date.now() }, // evita respuestas cacheadas (p.ej. un 404 previo)
    }
  );
  return response;
};
export const searchProducts = async (productData) => {
  try {
    // Cancelar la solicitud anterior si existe (evita respuestas fuera de orden al tipear)
    if (searchCancelTokenSource) {
      searchCancelTokenSource.cancel('Cancel previous search request');
    }

    const { page, text, equivalenceId, rows = 100 } = productData;
    searchCancelTokenSource = axios.CancelToken.source();

    let url = text
      ? `${apiUrl}/api/productos?rows=${rows}&page=${page}&data=${text}`
      : `${apiUrl}/api/productos?rows=${rows}&page=${page}`;
    url = equivalenceId ? url + `&equivalenceId=${equivalenceId}` : url;

    const products = await axios.get(url, {
      withCredentials: true,
      cancelToken: searchCancelTokenSource.token,
    });

    // Restablecer después de éxito
    searchCancelTokenSource = null;
    return products.data;
  } catch (error) {
    if (axios.isCancel(error)) {
      // No propagar cancelaciones explícitas
      return;
    }
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    // Restablecer en error
    searchCancelTokenSource = null;
    throw error;
  }
};
export const searchExtraProducts = async (productData) => {
  try {
    // Cancelar la solicitud anterior si existe
    if (cancelTokenSource) {
      cancelTokenSource.cancel('Cancelando la solicitud anterior.');
    }

    // Crear un nuevo token de cancelación
    cancelTokenSource = axios.CancelToken.source();

    const url = `${apiUrl}/api/productos/search`;
    const response = await axios.post(url, productData, {
      withCredentials: true,
      cancelToken: cancelTokenSource.token, // Asociar el token de cancelación
    });

    // Restablecer el token después de una solicitud exitosa
    cancelTokenSource = null;

    return response.data;
  } catch (error) {
    if (axios.isCancel(error)) {
      console.log('Solicitud cancelada:', error.message);
    } else if (error.response?.status === 401) {
      window.location.href = '/';
    }
    // Restablecer el token en caso de error
    cancelTokenSource = null;
    throw error;
  }
};
export const searchProductPage = async (productData) => {
  try {
    const { data } = await axios.get(
      `${apiUrl}/api/productos/search/prod?data=${productData.dataSearch}&cant=${productData.cant}&page=${productData.page}`,
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};
export const searchOneProduct = async (productData) => {
  try {
    const { data } = await axios.get(
      `${apiUrl}/api/productos/search/prod?data=${productData.dataSearch}&cant=${productData.cant}&page=${productData.page}`,
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};
export const updateStock = async (productData) => {
  try {
    const { items, controlOrderId } = productData;
    const newItems = items.map((item) => {
      const newItem = {
        productId: item.productId,
        brandId: item.brandId,
        amount: item.amount,
      };
      return newItem;
    });
    const { data } = await axios.put(
      `${apiUrl}/api/productos/update/stock/add`,
      { items: newItems, controlOrderId: controlOrderId },
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const deleteProduct = async (productId) => {
  try {
    const { data } = await axios.delete(
      `${apiUrl}/api/productos/${productId}`,
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const updateProduct = async (update) => {
  try {
    const { productId, updateData } = update;
    const { images, ...rest } = updateData;
    const formData = new FormData();

    // Agregar los datos del producto
    for (let prop in rest) {
      // Always send stock and location (even if null/empty) to allow clearing values
      if (prop === 'stock' || prop === 'location') {
        formData.append(prop, rest[prop] !== null && rest[prop] !== undefined ? rest[prop] : '');
      } else if (rest[prop] !== null && rest[prop] !== undefined) {
        formData.append(prop, rest[prop]);
      }
    }
    // Agregar las imágenes al FormData
    if (images?.length > 0) {
      images.forEach((file, index) => {
        formData.append(`images`, file);
      });
    }

    // Enviar la solicitud PATCH con los datos del producto y las imágenes
    const { data } = await axios.patch(
      `${apiUrl}/api/productos/${productId}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        withCredentials: true,
      }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const getProductId = async (id) => {
  try {
    const { data } = await axios.get(`${apiUrl}/api/productos/detail/${id}`, {
      withCredentials: true,
    });
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const getAllProduct = async () => {
  try {
    const products = await axios.get(`${apiUrl}/api/productos/pr`, {
      withCredentials: true,
    });
    return products.data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const getFileProducts = async (filterProducts) => {
  try {
    // console.log(clientId);
    const res = await axios.post(
      `${apiUrl}/api/productos/all/admin`,
      filterProducts,
      {
        withCredentials: true,
        responseType: 'blob', // Configura el tipo de respuesta esperado como 'blob'
      }
    );
    return res;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const downloadProductTemplate = async () => {
  try {
    const res = await axios.get(`${apiUrl}/api/productos/template`, {
      withCredentials: true,
      responseType: 'blob',
    });
    return res;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const updateActiveSupplier = async (productId, supplierId) => {
  try {
    const { data } = await axios.put(
      `${apiUrl}/api/productos/update/active-supplier?productId=${productId}&supplierId=${supplierId}`,
      {},
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const updateProductSupplierPrice = async (productId, supplierId, price) => {
  try {
    const { data } = await axios.put(
      `${apiUrl}/api/productos/update/supplier-price?productId=${productId}&supplierId=${supplierId}&price=${price}`,
      {},
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const getBrands = async () => {
  try {
    const { data } = await axios.get(`${apiUrl}/api/brand`, { withCredentials: true });
    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const searchProductsAndEquivalences = async (searchData) => {
  try {
    const { data } = await axios.post(
      `${apiUrl}/api/productos/search/mixed`,
      searchData,
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const exportEquivalences = async (searchData) => {
  try {
    const response = await axios.post(
      `${apiUrl}/api/productos/search/mixed/export`,
      searchData,
      { withCredentials: true, responseType: 'blob' }
    );
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'equivalencias.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const importEquivalences = async (file) => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const { data } = await axios.post(
      `${apiUrl}/api/productos/search/mixed/import`,
      formData,
      { withCredentials: true, headers: { 'Content-Type': 'multipart/form-data' } }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const updateProductBrand = async (productId, brandId) => {
  try {
    const { data } = await axios.put(
      `${apiUrl}/api/productos/update/brand?productId=${productId}&brandId=${brandId}`,
      {},
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const bulkAssignActiveSupplier = async (brandId, supplierId) => {
  try {
    const { data } = await axios.put(
      `${apiUrl}/api/productos/update/bulk/assign-active-supplier`,
      { brandId, supplierId },
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const uploadProductImage = async (productId, file) => {
  try {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await axios.post(
      `${apiUrl}/api/productos/${productId}/images`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        withCredentials: true,
      }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

export const resetProductsPriceDate = async (productIds) => {
  try {
    const { data } = await axios.post(
      `${apiUrl}/api/productos/reset-price-date`,
      { productIds },
      { withCredentials: true }
    );
    return data;
  } catch (error) {
    if (error.response?.status == 401) {
      window.location.href = '/';
    }
    throw error;
  }
};

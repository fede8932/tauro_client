import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as productRequest from '../request/productRequest';
const initState = {
  loading: false,
  data: { list: [], totalRows: 0, totalPages: 0 },
  error: '',
};
export const productCreateRequest = createAsyncThunk(
  'PRODUCT_CREATE',
  productRequest.createProduct
);
export const productsFileCreateRequest = createAsyncThunk(
  'PRODUCTS_FILE_CREATE',
  productRequest.addProductsFile
);

export const searchProductRequest = createAsyncThunk(
  'SEARCH_PRODUCT',
  productRequest.searchProduct
);

export const searchProductsRequest = createAsyncThunk(
  'SEARCH_PRODUCTS',
  productRequest.searchProducts
);

export const searchProductsExtraRequest = createAsyncThunk(
  'SEARCH_EXTRA_PRODUCTS',
  productRequest.searchExtraProducts
);

export const deleteProductRequest = createAsyncThunk(
  'DELETE_PRODUCT',
  productRequest.deleteProduct
);

export const updateProductRequest = createAsyncThunk(
  'UPDATE_PRODUCT',
  productRequest.updateProduct
);

export const resetProductsPriceDateRequest = createAsyncThunk(
  'RESET_PRODUCTS_PRICE_DATE',
  productRequest.resetProductsPriceDate
);

const productSlice = createSlice({
  name: 'product',
  initialState: initState,
  reducers: {
    resetProductSearch: (state, action) => {
      state.error = '';
      state.loading = false;
      state.data = initState.data;
    },
    patchProductInList: (state, action) => {
      const payload = action.payload || {};
      if (!payload.id) return;
      state.data.list = state.data.list.map((prod) => {
        if (prod.id != payload.id) return prod;
        const updated = { ...prod };
        if (payload.activeSupplierId !== undefined) updated.activeSupplierId = payload.activeSupplierId;
        if (payload.supplier !== undefined) updated.supplier = payload.supplier;
        if (payload.price !== undefined) updated.price = payload.price;
        if (payload.fechaActualizacion !== undefined) updated.fechaActualizacion = payload.fechaActualizacion;
        if (payload.fechaActualizacionPrecio !== undefined) updated.fechaActualizacionPrecio = payload.fechaActualizacionPrecio;
        return updated;
      });
    },
  },
  extraReducers: {
    [productCreateRequest.pending]: (state, action) => {
      state.loading = true;
    },
    [productCreateRequest.rejected]: (state, action) => {
      state.loading = false;
      state.error = action.error.message;
    },
    [productCreateRequest.fulfilled]: (state, action) => {
      state.loading = false;
    },
    [updateProductRequest.pending]: (state, action) => {
      state.loading = true;
    },
    [updateProductRequest.rejected]: (state, action) => {
      state.loading = false;
      state.error = action.error.message;
    },
    [updateProductRequest.fulfilled]: (state, action) => {
      state.loading = false;
      const payload = action.payload || {};
      const newList = state.data.list.map((prod) => {
        if (prod.id == payload.id) {
          const updated = { ...prod };
          if (payload.location !== undefined) updated.location = payload.location;
          if (payload.article !== undefined) updated.article = payload.article;
          if (payload.description !== undefined) updated.description = payload.description;
          if (payload.stock !== undefined) updated.stock = payload.stock;
          if (payload.rentabilidad !== undefined) updated.rentabilidad = payload.rentabilidad;
          if (payload.fechaActualizacion !== undefined) updated.fechaActualizacion = payload.fechaActualizacion;
          if (payload.fechaActualizacionPrecio !== undefined) updated.fechaActualizacionPrecio = payload.fechaActualizacionPrecio;
          if (Array.isArray(payload.images)) updated.images = payload.images;
          return updated;
        }
        return prod;
      });
      state.data.list = newList;
    },
    [productsFileCreateRequest.pending]: (state, action) => {
      state.loading = true;
    },
    [productsFileCreateRequest.rejected]: (state, action) => {
      state.loading = false;
      state.error = action.error.message;
    },
    [productsFileCreateRequest.fulfilled]: (state, action) => {
      state.loading = false;
    },
    [searchProductRequest.pending]: (state, action) => {
      state.loading = true;
    },
    [searchProductRequest.rejected]: (state, action) => {
      state.loading = false;
      state.error = action.error.message;
    },
    [searchProductRequest.fulfilled]: (state, action) => {
      state.loading = false;
      state.data = action.payload;
    },
    [searchProductsRequest.pending]: (state, action) => {
      state.loading = true;
    },
    [searchProductsRequest.rejected]: (state, action) => {
      state.loading = false;
      state.error = action.error.message;
    },
    [searchProductsRequest.fulfilled]: (state, action) => {
      state.loading = false;
      state.data = action.payload;
    },
    [searchProductsExtraRequest.pending]: (state, action) => {
      state.loading = true;
    },
    [searchProductsExtraRequest.rejected]: (state, action) => {
      state.loading = false;
      state.error = action.error.message;
    },
    [searchProductsExtraRequest.fulfilled]: (state, action) => {
      state.loading = false;
      state.data = action.payload;
    },
    [deleteProductRequest.pending]: (state, action) => {
      state.loading = true;
    },
    [deleteProductRequest.rejected]: (state, action) => {
      state.loading = false;
      state.error = action.error.message;
    },
    [deleteProductRequest.fulfilled]: (state, action) => {
      const newList = state.data.list.filter(
        (prod) => prod.id !== action.payload
      );
      state.loading = false;
      state.data.list = newList;
    },
    [resetProductsPriceDateRequest.fulfilled]: (state, action) => {
      const payload = action.payload || {};
      const ids = Array.isArray(payload.productIds) ? payload.productIds : [];
      if (!payload.fechaActualizacionPrecio || ids.length === 0) return;
      const idSet = new Set(ids);
      state.data.list = state.data.list.map((prod) =>
        idSet.has(prod.id)
          ? { ...prod, fechaActualizacionPrecio: payload.fechaActualizacionPrecio }
          : prod
      );
    },
  },
});

export const { resetProductSearch, patchProductInList } = productSlice.actions;

export default productSlice.reducer;

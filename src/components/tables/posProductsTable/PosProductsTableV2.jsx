import { AgGridReact } from 'ag-grid-react';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-quartz.css';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { searchProductsAndEquivalencesRequest } from '../../../redux/productEquivalence';
import { discountApplicationV2, numberToString } from '../../../utils';
import { getPriceFreshness } from '../../../utils/priceFreshness';
import { uploadProductImage, exportEquivalences } from '../../../request/productRequest';
import { uploadEquivalenceImage, editDescriptionEquivalence } from '../../../request/equivalencesRequest';
import Swal from 'sweetalert2';
import { Pagination, Select } from 'semantic-ui-react';
import styles from './productsTables.module.css';
import IconButonUsersTable from '../../../commonds/iconButtonUsersTable/IconButonUsersTable';
import {
  resetFilterProduct,
  setFilterProduct,
} from '../../../redux/filtersProducts';
import { Button } from 'react-bootstrap';
import ProtectedComponent from '../../../protected/protectedComponent/ProtectedComponent';
import ActionModalContainer from '../../../containers/ActionModalContainer';

const UploadImageButton = ({ onUpload, popupText, icon, loading }) => {
  const inputRef = useRef(null);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
    }
    e.target.value = '';
  };

  return (
    <>
      <input
        type="file"
        accept="image/*"
        ref={inputRef}
        onChange={handleChange}
        style={{ display: 'none' }}
      />
      <IconButonUsersTable
        popupText={popupText}
        fn={handleClick}
        icon={loading ? 'fa-solid fa-spinner fa-spin' : icon}
        iconInitialStyle={loading ? 'iconStyleGrey' : 'iconStyleGreen'}
      />
    </>
  );
};

const CustomComp = ({ data, props }) => {
  const { selectClientId, addProduct, customerDiscounts, refreshSearch } = props;
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (file) => {
    setUploading(true);
    try {
      if (data.type === 'EQUIVALENCE') {
        await uploadEquivalenceImage(data.id, file);
      } else {
        await uploadProductImage(data.id, file);
      }
      refreshSearch();
    } catch (error) {
      console.error('Error al subir imagen:', error);
    } finally {
      setUploading(false);
    }
  };

  if (data.type === 'EQUIVALENCE') {
    const equivImages = [
      ...(data.image ? [data.image] : []),
      ...(Array.isArray(data.images) ? data.images : []),
    ].filter((img, i, arr) => img?.url && arr.findIndex((x) => x.url === img.url) === i);
    return (
      <div className={styles.buttonContainer}>
        <ActionModalContainer
          type="infoProduct"
          icon="fa-regular fa-images"
          size="lg"
          popupText="Ver imagen de equivalencia"
          images={equivImages}
        />
        <UploadImageButton
          onUpload={handleUpload}
          popupText="Cargar imagen de equivalencia"
          icon="fa-solid fa-upload"
          loading={uploading}
        />
      </div>
    );
  }

  const productMock = {
      price: { price: data.cost },
      brand: { id: data.brandId, rentabilidad: data.rentabilidad }
  };

  const productImages = data.images || [];

  return (
    <div className={styles.buttonContainer}>
      <ActionModalContainer
        type="infoProduct"
        icon="fa-regular fa-images"
        size="lg"
        popupText="Ver imagen del producto"
        images={productImages}
      />
      <UploadImageButton
        onUpload={handleUpload}
        popupText="Cargar imagen del producto"
        icon="fa-solid fa-upload"
        loading={uploading}
      />
      <ProtectedComponent listAccesss={[1, 2, 5, 6]}>
        <IconButonUsersTable
          disabled={!selectClientId}
          popupText="Agregar a orden"
          fn={() =>
            addProduct(
              data.id,
              data.brandId,
              data.article,
              discountApplicationV2(customerDiscounts, productMock, true).initPrice,
              data.description
            )
          }
          icon="fa-solid fa-cart-plus"
          iconInitialStyle={
            !selectClientId ? 'iconStyleGrey' : 'iconStyleGreen'
          }
        />
      </ProtectedComponent>
    </div>
  );
};

const HeaderInput = (props) => {
  const { title, name } = props;
  const dispatch = useDispatch();
  const filterProducts = useSelector((state) => state.filterProduct);
  const [inp, setInp] = useState(false);
  const [debouncedValue, setDebouncedValue] = useState(filterProducts[name]);
  const inputRef = useRef(null);
  const debounceTimeoutRef = useRef(null);

  const onTitleClick = () => {
    setInp(true);
  };

  const onInputChange = (e) => {
    const value = e.target.value;
    setDebouncedValue(value);

    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    debounceTimeoutRef.current = setTimeout(() => {
      dispatch(setFilterProduct({ name: 'page', value: 1 }));
      dispatch(setFilterProduct({ name, value }));
    }, 500);
  };

  const handleClickOutside = () => {
    if (!filterProducts[name]) {
      setInp(false);
    }
  };

  useEffect(() => {
    if (inp && inputRef.current) {
      inputRef.current.focus();
    }
  }, [inp]);

  useEffect(() => {
    if (inp) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [filterProducts, inp]);

  return inp ? (
    <input
      ref={inputRef}
      className={styles.input}
      value={debouncedValue}
      onChange={onInputChange}
    />
  ) : (
    <span onClick={onTitleClick}>{title}</span>
  );
};

// Componente interno memoizado que maneja su propio estado de expansión
const AgGridWrapper = React.memo(function AgGridWrapper({ 
  equivalences, 
  standaloneProducts, 
  selectClientId, 
  customerDiscounts, 
  addProduct,
  refreshSearch
}) {
  const gridRef = useRef(null);
  const containerRef = useRef(null);
  const [expandedIds, setExpandedIds] = useState([]);
  const pendingScrollRef = useRef(null);
  const [descriptionOverrides, setDescriptionOverrides] = useState({});
  const equivalencesRef = useRef(equivalences);
  const [activeEdit, setActiveEdit] = useState(null);
  const activeEditRef = useRef(null);

  useEffect(() => {
    equivalencesRef.current = equivalences;
    setDescriptionOverrides({});
  }, [equivalences]);

  const getGridViewport = useCallback(() => {
    return containerRef.current?.querySelector('.ag-body-viewport');
  }, []);

  const toggleExpand = useCallback((eqId) => {
    // Guardar scroll de TODOS los posibles contenedores ANTES de cambiar el estado
    const viewport = containerRef.current?.querySelector('.ag-body-viewport');
    const savedScroll = {
      viewport: viewport?.scrollTop ?? 0,
      window: window.scrollY,
    };
    pendingScrollRef.current = savedScroll;

    setExpandedIds(prev => {
      if (prev.includes(eqId)) {
        return prev.filter(e => e !== eqId);
      } else {
        return [...prev, eqId];
      }
    });
  }, []);

  // Restaurar scroll después de que React actualice el DOM
  useEffect(() => {
    if (pendingScrollRef.current === null) return;
    const saved = pendingScrollRef.current;
    pendingScrollRef.current = null;

    // Restaurar en el próximo frame para que el DOM ya esté actualizado
    requestAnimationFrame(() => {
      const viewport = containerRef.current?.querySelector('.ag-body-viewport');
      if (viewport) viewport.scrollTop = saved.viewport;
      window.scrollTo(0, saved.window);

      // Doble seguridad: restaurar de nuevo por si Ag-Grid sobreescribe
      requestAnimationFrame(() => {
        const vp = containerRef.current?.querySelector('.ag-body-viewport');
        if (vp) vp.scrollTop = saved.viewport;
        window.scrollTo(0, saved.window);
      });
    });
  }, [expandedIds]);

  const rowData = useMemo(() => {
    const rows = [];

    equivalences.forEach(eq => {
      rows.push({
        ...eq,
        description: descriptionOverrides[eq.id] ?? eq.description,
        type: 'EQUIVALENCE',
        brandName: 'Equivalencia',
        stockValue: eq.totalStock,
        priceValue: null,
        _isExpanded: expandedIds.includes(eq.id)
      });
      if (expandedIds.includes(eq.id)) {
        (eq.products || []).filter((prod) => prod.brandEcommerce !== false).forEach(prod => {
          rows.push({
            ...prod,
            type: 'EQUIV_PRODUCT',
            parentId: eq.id,
            parentCode: eq.code,
            brandName: prod.brand,
            stockValue: prod.stock,
            priceValue: prod.price,
            _matched: prod.matchedBySearch === true
          });
        });
      }
    });

    standaloneProducts.forEach(prod => {
      rows.push({
        ...prod,
        type: 'PRODUCT',
        brandName: prod.brand,
        stockValue: prod.stock,
        priceValue: prod.price
      });
    });

    return rows;
  }, [equivalences, standaloneProducts, expandedIds, descriptionOverrides]);

  const columnDefs = useMemo(() => [
    {
        headerName: '',
        field: 'expand',
        width: 50,
        cellRenderer: (params) => {
          if (params.data.type !== 'EQUIVALENCE') return null;
          const isExpanded = params.data._isExpanded;
          return (
            <div 
              onClick={() => params.context.toggleExpand(params.data.id)} 
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}
            >
              <i 
                className={`fa-solid ${isExpanded ? 'fa-minus' : 'fa-plus'}`} 
                style={{ 
                    color: isExpanded ? 'red' : 'green', 
                    fontSize: '18px',
                    fontWeight: 'bold'
                }}
              ></i>
            </div>
          );
        }
    },
    {
        headerName: 'Cod. Tauro',
        field: 'code',
        width: 140,
        headerComponent: () => <HeaderInput title="Cod. Tauro" name={'code'} />,
        valueGetter: (params) => {
            switch(params.data.type) {
                case 'EQUIVALENCE': return params.data.code || 'Equivalencia SC';
                case 'EQUIV_PRODUCT': return params.data.parentCode ? `↳ ${params.data.parentCode}` : 'Producto SC';
                case 'PRODUCT': return '';
                default: return '';
            }
        },
        cellStyle: (params) => {
            if (params.data.type === 'EQUIV_PRODUCT') return { paddingLeft: '20px', fontStyle: 'italic' };
            if (params.data.type === 'EQUIVALENCE') return { fontWeight: 'bold' };
            return null;
        }
    },
    {
      headerName: 'Artículo',
      field: 'article',
      headerComponent: () => <HeaderInput title="Artículo" name={'article'} />,
      width: 150,
      filterParams: {
        filterOptions: ['contains'],
        suppressFilterButton: true,
      },
      cellStyle: (params) => {
         if (params.data.type === 'EQUIV_PRODUCT') return { paddingLeft: '20px' };
         return null;
      }
    },
    {
      headerName: 'Descripción',
      field: 'description',
      headerComponent: () => (
        <HeaderInput title="Descripción" name={'description'} />
      ),
      editable: (params) => params.data.type === 'EQUIVALENCE',
      valueGetter: (params) => {
        if (!params.data.description) return '';
        const desc = params.data.description;
        if (/^despiece/i.test(desc)) return 'DESPIECE';
        return desc.toUpperCase();
      },
      valueSetter: (params) => {
        params.data.description = params.newValue;
        return true;
      },
      cellRenderer: (params) => {
        if (params.data.type === 'EQUIVALENCE') {
          const count = (params.data.products || []).filter((p) => p.brandEcommerce !== false).length;
          const desc = params.data.description
            ? (/^despiece/i.test(params.data.description) ? 'DESPIECE' : params.data.description.toUpperCase())
            : '';
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '100%' }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                {desc}
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '22px',
                  height: '22px',
                  padding: '0 7px',
                  borderRadius: '11px',
                  backgroundColor: '#ede7f6',
                  color: '#5e35b1',
                  fontSize: '11px',
                  fontWeight: 600,
                  flexShrink: 0,
                  lineHeight: 1,
                }}
                title={`${count} producto${count !== 1 ? 's' : ''} en esta equivalencia`}
              >
                {count}
              </span>
            </div>
          );
        }
        if (params.data.type === 'EQUIV_PRODUCT') {
          const desc = params.data.description
            ? (/^despiece/i.test(params.data.description) ? 'DESPIECE' : params.data.description.toUpperCase())
            : '';
          return <span style={{ paddingLeft: '20px' }}>{desc}</span>;
        }
        const desc = params.data.description
          ? (/^despiece/i.test(params.data.description) ? 'DESPIECE' : params.data.description.toUpperCase())
          : '';
        return <span>{desc}</span>;
      },
      width: 500,
      filterParams: {
        filterOptions: ['contains'],
        suppressFilterButton: true,
      },
    },
    {
      headerName: 'Marca',
      field: 'brandName',
      headerComponent: () => <HeaderInput title="Marca" name={'brand'} />,
      width: 150,
      filterParams: {
        filterOptions: ['contains'],
        suppressFilterButton: true,
      },
    },
    {
      headerName: 'Stock',
      field: 'stockValue',
      filter: false,
      width: 80,
    },
    {
      headerName: 'Ubicación',
      field: 'location',
      sortable: false,
      filter: false,
      width: 100,
    },
    {
      headerName: 'Precio venta',
      headerComponent: () => (
        <span title="incluye iva">Precio venta</span>
      ),
      field: 'sellPriceIva',
      sortable: false,
      cellRenderer: (params) => {
        if (params.data.type === 'EQUIVALENCE') return null;

        const productMock = {
            price: { price: params.data.cost },
            brand: { id: params.data.brandId, rentabilidad: params.data.rentabilidad }
        };
        
        return (
            <ProtectedComponent listAccesss={[1, 2, 3, 5, 6]}>
            {params.context.selectClientId ? (
                <span>
                {params.data.priceValue
                    ? `$ ${numberToString(
                        discountApplicationV2(params.context.customerDiscounts, productMock, true)
                        .endPrice
                    )}`
                    : ''}
                </span>
            ) : (
                <span>
                {params.data.priceValue
                    ? `$ ${numberToString(params.data.priceValue)}`
                    : ''}
                </span>
            )}
            </ProtectedComponent>
        );
      },
      cellStyle: (params) => {
        if (params.data.type === 'EQUIVALENCE') return null;
        return getPriceFreshness(params.data.fechaActualizacionPrecio).cellStyle;
      },
      tooltipValueGetter: (params) => {
        if (params.data.type === 'EQUIVALENCE') return null;
        return getPriceFreshness(params.data.fechaActualizacionPrecio).tooltip;
      },
      filter: false,
      width: 125,
    },
    {
      headerName: 'Acciones',
      cellRenderer: (params) => (
        <CustomComp
          data={params.data}
          props={{
            selectClientId: params.context.selectClientId,
            addProduct: params.context.addProduct,
            customerDiscounts: params.context.customerDiscounts,
            refreshSearch: params.context.refreshSearch,
          }}
        />
      ),
      field: 'actions',
      sortable: false,
      filter: false,
      width: 160,
    },
  ], []);

  const defaultColDef = useMemo(() => ({
    sortable: false
  }), []);

  const onCellValueChanged = useCallback(async (params) => {
    if (params.column.getColId() !== 'description' || params.data.type !== 'EQUIVALENCE') return;
    if (params.oldValue === params.newValue) return;

    try {
      await editDescriptionEquivalence({ id: params.data.id, description: params.data.description });
      setDescriptionOverrides(prev => ({ ...prev, [params.data.id]: params.data.description }));
    } catch (error) {
      Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo actualizar la descripción' });
      const eq = equivalencesRef.current.find(e => e.id === params.data.id);
      if (eq) {
        params.data.description = eq.description;
      }
      params.api.refreshCells({ rowNodes: [params.node], force: true });
    }
  }, []);

  useEffect(() => {
    activeEditRef.current = activeEdit;
  }, [activeEdit]);

  const getEditingValue = useCallback(() => {
    const input = containerRef.current?.querySelector('.ag-cell-inline-editing input');
    return input ? input.value : null;
  }, []);

  const onCellEditingStarted = useCallback((params) => {
    if (params.column.getColId() !== 'description') return;
    setActiveEdit({
      id: params.data.id,
      oldValue: params.value,
      node: params.node,
      column: params.column,
    });
  }, []);

  const onCellEditingStopped = useCallback(() => {
    setActiveEdit(null);
  }, []);

  const reDispatchClick = useCallback((e, target) => {
    const el = target?.closest?.('button, a, [role="button"]');
    if (!el) return;
    setTimeout(() => {
      el.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, view: window })
      );
    }, 0);
  }, []);

  const handleOutsideMousedown = useCallback((e) => {
    const edit = activeEditRef.current;
    if (!edit) return;

    const target = e.target;
    if (!(target instanceof Element)) return;
    if (containerRef.current?.contains(target)) return;
    if (target.closest('.swal2-container')) return;

    const isAction = !!target.closest('button, a, [role="button"]');
    const currentValue = getEditingValue();
    const hasChanges = currentValue !== edit.oldValue;

    if (!hasChanges) {
      gridRef.current?.api?.stopEditing(true);
      return;
    }

    if (!isAction) {
      gridRef.current?.api?.stopEditing(false);
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    Swal.fire({
      title: 'Cambios sin guardar',
      text: 'Hay una edición sin guardar en la descripción de la equivalencia.',
      icon: 'warning',
      showDenyButton: true,
      showCancelButton: true,
      confirmButtonText: 'Guardar',
      denyButtonText: 'Descartar',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        gridRef.current?.api?.stopEditing(false);
        reDispatchClick(e, target);
      } else if (result.isDenied) {
        gridRef.current?.api?.stopEditing(true);
        reDispatchClick(e, target);
      }
    });
  }, [getEditingValue, reDispatchClick]);

  useEffect(() => {
    document.addEventListener('mousedown', handleOutsideMousedown, true);
    return () => {
      document.removeEventListener('mousedown', handleOutsideMousedown, true);
    };
  }, [handleOutsideMousedown]);

  const context = useMemo(() => ({
    selectClientId,
    customerDiscounts,
    addProduct,
    toggleExpand,
    refreshSearch
  }), [selectClientId, customerDiscounts, addProduct, toggleExpand, refreshSearch]);

  // Refresh cells when selectClientId or customerDiscounts change
  useEffect(() => {
    if (gridRef.current && gridRef.current.api) {
      gridRef.current.api.refreshCells({ force: true });
    }
  }, [selectClientId, customerDiscounts]);

  return (
    <div ref={containerRef} style={{ height: '100%', width: '100%' }}>
      <AgGridReact
        ref={gridRef}
        rowData={rowData}
        columnDefs={columnDefs}
        defaultColDef={defaultColDef}
        context={context}
        onCellValueChanged={onCellValueChanged}
        onCellEditingStarted={onCellEditingStarted}
        onCellEditingStopped={onCellEditingStopped}
        enableBrowserTooltips={true}
        stopEditingWhenCellsLoseFocus={false}
        getRowId={(params) => params.data.type === 'EQUIVALENCE' ? `equiv-${params.data.id}` : `prod-${params.data.id}-${params.data.parentId || ''}`}
        getRowStyle={(params) => {
            if (params.data.type === 'EQUIVALENCE') {
                return { background: '#f8f9fa' };
            }
            if (params.data.type === 'EQUIV_PRODUCT') {
                if (params.data._matched) {
                    return { background: '#e8f5e9', fontWeight: 'bold' };
                }
                return { background: '#ffffff' };
            }
            return null;
        }}
      />
    </div>
  );
});

function PosProductsTableV2(props) {
  const { selectClientId, customerDiscounts, addProduct } = props;
  const filterProducts = useSelector((state) => state.filterProduct);
  const productEquivalence = useSelector((state) => state.productEquivalence);
  const dispatch = useDispatch();
  const [exporting, setExporting] = useState(false);

  const searchFilters = useMemo(
    () => ({ ...filterProducts, includeProductsInEquivalences: true }),
    [filterProducts]
  );

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      await exportEquivalences(searchFilters);
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo exportar el Excel',
      });
    } finally {
      setExporting(false);
    }
  }, [searchFilters]);

  useEffect(() => {
    if (props.onExportReady) props.onExportReady(handleExport, exporting);
  }, [handleExport, exporting, props.onExportReady]);

  const refreshSearch = useCallback(() => {
    dispatch(searchProductsAndEquivalencesRequest(searchFilters));
  }, [dispatch, searchFilters]);

  useEffect(() => {
    dispatch(searchProductsAndEquivalencesRequest(searchFilters));
  }, [dispatch, searchFilters]);

  const selectChange = (e, d) => {
    dispatch(setFilterProduct({ name: 'pageSize', value: d.value }));
  };

  const changePage = (e, d) => {
    dispatch(setFilterProduct({ name: 'page', value: d.activePage }));
  };

  // Memoizar los datos para evitar re-renders innecesarios del AgGridWrapper
  const equivalences = useMemo(() => productEquivalence.data.list || [], [productEquivalence.data.list]);
  const standaloneProducts = useMemo(() => productEquivalence.data.standaloneProducts || [], [productEquivalence.data.standaloneProducts]);

  return (
    <div className={'ag-theme-quartz'} style={{ height: 685, zoom: 0.96 }}>
      <AgGridWrapper
        equivalences={equivalences}
        standaloneProducts={standaloneProducts}
        selectClientId={selectClientId}
        customerDiscounts={customerDiscounts}
        addProduct={addProduct}
        refreshSearch={refreshSearch}
      />
      <div className={styles.paginationContainer}>
        <span>{`Se encontraron ${productEquivalence.data.totalPages} páginas con ${productEquivalence.data.totalRows} resultados.`}</span>
        <div className={styles.pagination}>
          <div style={{ marginRight: '10px' }}>
            <Select
              width="10px"
              defaultValue={filterProducts.pageSize}
              onChange={selectChange}
              options={[
                { key: 20, value: 20, text: 20 },
                { key: 50, value: 50, text: 50 },
                { key: 100, value: 100, text: 100 },
              ]}
            />
          </div>
          <Pagination
            boundaryRange={0}
            activePage={filterProducts.page}
            ellipsisItem={null}
            firstItem={null}
            lastItem={null}
            siblingRange={1}
            totalPages={productEquivalence.data.totalPages}
            onPageChange={changePage}
          />
          <Button
            type="button"
            style={{
              backgroundColor: 'grey',
              border: '1px solid grey',
              height: '40px',
              width: '100px',
              marginLeft: '10px',
            }}
            onClick={() => {
              dispatch(resetFilterProduct(null));
            }}
          >
            Limpiar
          </Button>
        </div>
      </div>
    </div>
  );
}

export default PosProductsTableV2;

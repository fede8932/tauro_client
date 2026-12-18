import React, { useState, useRef, useCallback } from 'react';
import CustomInput from '../../commonds/putInput/CustomInput';
import { FormProvider } from 'react-hook-form';
import styles from './editProduct.module.css';
import { Button, Spinner } from 'react-bootstrap';
import FileInput from '../../commonds/inputFile/InputFile';
import ProtectedComponent from '../../protected/protectedComponent/ProtectedComponent';
import { getBrandsByData } from '../../request/brandRequest';
import Swal from 'sweetalert2';
import { dateConverterWHour } from '../../utils';
import { getPriceFreshness } from '../../utils/priceFreshness';

function EditProduct(props) {
  const { methods, product, update, files, onChangeActiveSupplier, onUpdateSupplierPrice, onUpdateProductBrand, onResetPriceDate } = props;
  const priceFreshness = getPriceFreshness(product?.data?.fechaActualizacionPrecio);
  const [changingSupplier, setChangingSupplier] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState(null);
  const [priceInput, setPriceInput] = useState('');
  const [brandSearch, setBrandSearch] = useState('');
  const [brandResults, setBrandResults] = useState([]);
  const [brandSearching, setBrandSearching] = useState(false);
  const [showBrandDropdown, setShowBrandDropdown] = useState(false);
  const [changingBrand, setChangingBrand] = useState(false);
  const brandSearchTimeout = useRef(null);

  const brandSuppliers = product?.data?.brand?.brandSuppliers || [];
  const supplierPrices = product?.data?.supplierPrices || [];
  const activeSupplierId = product?.data?.activeSupplierId;
  const purchasePrice = product?.data?.purchasePrice;
  const calculatedSalePrice = product?.data?.calculatedSalePrice;
  const activeSupplier = product?.data?.activeSupplier;
  const activeSupplierInBrand = brandSuppliers.some((bs) => bs.supplierId === activeSupplierId);
  const orphanActiveSupplier = activeSupplierId && !activeSupplierInBrand ? activeSupplier : null;


  const handleSupplierChange = async (supplierId) => {
    if (supplierId === activeSupplierId) return;
    setChangingSupplier(true);
    await onChangeActiveSupplier(product.data.id, supplierId);
    setChangingSupplier(false);
  };

  const handleStartEditPrice = (supplierId, currentPrice) => {
    setEditingPriceId(supplierId);
    setPriceInput(currentPrice != null ? String(currentPrice) : '');
  };

  const handleSavePrice = async (supplierId) => {
    const parsed = parseFloat(priceInput.replace(',', '.'));
    if (isNaN(parsed) || parsed < 0) return;
    await onUpdateSupplierPrice(product.data.id, supplierId, parsed);
    setEditingPriceId(null);
    setPriceInput('');
  };

  const handleCancelEditPrice = () => {
    setEditingPriceId(null);
    setPriceInput('');
  };

  const handleBrandSearchChange = useCallback((e) => {
    const value = e.target.value;
    setBrandSearch(value);
    if (brandSearchTimeout.current) clearTimeout(brandSearchTimeout.current);
    if (!value || value.length < 2) {
      setBrandResults([]);
      setShowBrandDropdown(false);
      return;
    }
    setBrandSearching(true);
    brandSearchTimeout.current = setTimeout(async () => {
      try {
        const results = await getBrandsByData(value);
        // Se muestran todas las marcas coincidentes (la compatibilidad
        // de proveedores se avisa al momento de asignar).
        setBrandResults(results || []);
        setShowBrandDropdown(true);
      } catch {
        setBrandResults([]);
      } finally {
        setBrandSearching(false);
      }
    }, 350);
  }, []);

  const getSupplierNames = (suppliers = []) =>
    suppliers.map(
      (bs) =>
        bs.supplier?.razonSocial || bs.supplier?.name || `ID ${bs.supplierId}`
    );

  const handleSelectBrand = async (brand) => {
    if (brand.id === product?.data?.brand?.id) {
      setShowBrandDropdown(false);
      setBrandSearch('');
      return;
    }

    const currentSupplierIds = brandSuppliers.map((bs) => bs.supplierId);
    const newSupplierIds = (brand.brandSuppliers || []).map((bs) => bs.supplierId);
    const commonIds = newSupplierIds.filter((id) => currentSupplierIds.includes(id));
    const hasCurrentSuppliers = currentSupplierIds.length > 0;
    const hasNewSuppliers = newSupplierIds.length > 0;

    let confirmResult = { isConfirmed: true };

    if (!hasNewSuppliers) {
      confirmResult = await Swal.fire({
        title: '¿Asignar marca sin proveedores?',
        html: `La marca <b>${brand.name}</b> no tiene proveedores asociados.<br/><br/>El producto quedará <b>sin proveedor activo y sin precio de compra</b> hasta que asocies un proveedor a la marca.<br/><br/>¿Deseás continuar?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, asignar igual',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#673ab7',
        cancelButtonColor: '#6c757d',
      });
    } else if (hasCurrentSuppliers && commonIds.length === 0) {
      const currentNames = getSupplierNames(brandSuppliers).join(', ') || '—';
      const newNames = getSupplierNames(brand.brandSuppliers).join(', ') || '—';
      const currentBrandName = product?.data?.brand?.name || 'Sin marca';
      confirmResult = await Swal.fire({
        title: '¿Cambiar marca del producto?',
        html: `Vas a cambiar de <b>${currentBrandName}</b> (proveedor: ${currentNames}) a <b>${brand.name}</b> (proveedor: ${newNames}).<br/><br/>No comparten proveedor, por lo que se <b>restablecerá el proveedor activo</b> y deberás <b>revisar / cargar los precios de compra</b> para la nueva marca.<br/><br/>¿Deseás continuar?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, cambiar marca',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#673ab7',
        cancelButtonColor: '#6c757d',
      });
    }

    setShowBrandDropdown(false);
    setBrandSearch('');
    if (!confirmResult.isConfirmed) return;

    setChangingBrand(true);
    await onUpdateProductBrand(product.data.id, brand.id);
    setChangingBrand(false);
  };

  return (
    <FormProvider {...methods}>
      <form>
        <div className={styles.inpFlex}>
          <div className={styles.medium}>
            <label>Artículo</label>
            <CustomInput
              readOnly={false}
              name="article"
              type="text"
              width="large"
              placeholder="Artículo"
              icon="fa-solid fa-id-card"
              validate={{ required: true }}
            />
          </div>
          <div className={styles.medium}>
            <label>Localización</label>
            <CustomInput
              readOnly={false}
              name="location"
              type="text"
              width="large"
              placeholder="Localización"
              icon="fa-solid fa-id-card"
              validate={{ required: false }}
            />
          </div>
          <div className={styles.medium}>
            <label>Rentabilidad (%)</label>
            <CustomInput
              readOnly={false}
              name="rentabilidad"
              type="text"
              width="large"
              placeholder="Ej: 30"
              icon="fa-solid fa-percent"
              validate={{ required: false }}
            />
          </div>
        </div>
        <ProtectedComponent listAccesss={[1, 2, 5]}>
          <div className={styles.medium}>
            <label>Stock</label>
            <CustomInput
              readOnly={false}
              name="stock"
              type="text"
              width="large"
              placeholder="Stock"
              icon="fa-solid fa-id-card"
              validate={{ required: true }}
            />
          </div>
        </ProtectedComponent>
        <div className={styles.brandSection}>
          <div className={styles.sectionHeader}>
            <i className="fa-solid fa-tag"></i>
            <span>Marca</span>
          </div>
          <div className={styles.currentBrand}>
            {product?.data?.brand ? (
              <span className={styles.brandBadge}>
                <i className="fa-solid fa-tag"></i>
                {product.data.brand.name}
                {changingBrand && <Spinner animation="border" size="sm" style={{ marginLeft: 8 }} />}
              </span>
            ) : (
              <span style={{ color: '#999', fontSize: 13 }}>Sin marca asignada</span>
            )}
          </div>
          <div className={styles.brandSearchWrapper}>
            <input
              type="text"
              className={styles.brandSearchInput}
              placeholder="Buscar marca para cambiar..."
              value={brandSearch}
              onChange={handleBrandSearchChange}
              onBlur={() => setTimeout(() => setShowBrandDropdown(false), 200)}
              onFocus={() => { if (brandResults.length > 0) setShowBrandDropdown(true); }}
            />
            {brandSearching && (
              <Spinner animation="border" size="sm" className={styles.brandSpinner} />
            )}
            {showBrandDropdown && brandResults.length > 0 && (
              <ul className={styles.brandDropdown}>
                {brandResults.map((b) => {
                  const bSupplierIds = (b.brandSuppliers || []).map((bs) => bs.supplierId);
                  const currentIds = brandSuppliers.map((bs) => bs.supplierId);
                  const hasCommon =
                    bSupplierIds.length === 0 || currentIds.length === 0
                      ? true
                      : bSupplierIds.some((id) => currentIds.includes(id));
                  const supplierHint =
                    bSupplierIds.length === 0
                      ? 'Sin proveedores'
                      : getSupplierNames(b.brandSuppliers).join(', ');
                  return (
                    <li
                      key={b.id}
                      className={styles.brandDropdownItem}
                      onMouseDown={() => handleSelectBrand(b)}
                      title={hasCommon ? '' : 'No comparte proveedor con la marca actual'}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {!hasCommon && (
                          <i
                            className="fa-solid fa-triangle-exclamation"
                            style={{ color: '#ff9800', fontSize: 12 }}
                          />
                        )}
                        <span>{b.name}</span>{' '}
                        <span className={styles.brandCode}>{b.code}</span>
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: bSupplierIds.length === 0 || !hasCommon ? '#b26a00' : '#888',
                          marginTop: 2,
                        }}
                      >
                        {supplierHint}
                        {!hasCommon && ' • Otro proveedor'}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            padding: '10px 12px',
            marginBottom: '12px',
            borderRadius: '6px',
            backgroundColor: '#f8f9fa',
            border: '1px solid #e0e0e0',
            fontSize: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <span>
              <strong>Últ. modificación:</strong>{' '}
              {product?.data?.fechaActualizacion
                ? dateConverterWHour(product.data.fechaActualizacion)
                : '—'}
            </span>
            <span>
              <strong>Últ. precio:</strong>{' '}
              {product?.data?.fechaActualizacionPrecio
                ? dateConverterWHour(product.data.fechaActualizacionPrecio)
                : 'Sin fecha'}
            </span>
            <span
              style={{
                backgroundColor: priceFreshness.backgroundColor,
                color: priceFreshness.color,
                border: `1px solid ${priceFreshness.borderColor}`,
                borderRadius: '4px',
                padding: '2px 8px',
                fontWeight: 600,
              }}
              title={priceFreshness.tooltip}
            >
              {priceFreshness.label}
            </span>
          </div>
          {onResetPriceDate && (
            <ProtectedComponent listAccesss={[1, 2, 5, 6]}>
              <Button
                type="button"
                size="sm"
                variant="outline-success"
                onClick={onResetPriceDate}
              >
                <i className="fa-solid fa-calendar-check" style={{ marginRight: 6 }}></i>
                Marcar precio como revisado hoy
              </Button>
            </ProtectedComponent>
          )}
        </div>
        {brandSuppliers.length > 0 ? (
          <div className={styles.supplierPricingSection}>
            <div className={styles.sectionHeader}>
              <i className="fa-solid fa-dollar-sign"></i>
              <span>Gestión de Precios por Proveedor</span>
            </div>
            
            <div className={styles.priceCardsGrid}>
              {brandSuppliers.map((bs) => {
                const isActive = bs.supplierId === activeSupplierId;
                const supplierPrice = supplierPrices.find(sp => sp.supplierId === bs.supplierId);
                const hasPrice = supplierPrice?.purchasePrice != null;
                const isEditing = editingPriceId === bs.supplierId;
                
                return (
                  <div
                    key={bs.supplier?.id}
                    className={`${styles.priceCard} ${isActive ? styles.activeCard : ''} ${!hasPrice ? styles.noPriceCard : ''}`}
                  >
                    <div className={styles.cardHeader}>
                      <div className={styles.supplierInfo}>
                        <div className={styles.supplierAvatar}>
                          {bs.supplier?.razonSocial?.charAt(0)?.toUpperCase()}
                        </div>
                        <div className={styles.supplierDetails}>
                          <span className={styles.supplierName}>
                            {bs.supplier?.razonSocial}
                          </span>
                          {isActive && (
                            <span className={styles.activeBadge}>
                              <i className="fa-solid fa-check-circle"></i> Activo
                            </span>
                          )}
                        </div>
                      </div>
                      {isActive && !changingSupplier && (
                        <div className={styles.activeIndicator}>
                          <i className="fa-solid fa-star"></i>
                        </div>
                      )}
                      {changingSupplier && bs.supplierId === activeSupplierId && (
                        <Spinner animation="border" size="sm" variant="primary" />
                      )}
                    </div>
                    
                    <div className={styles.cardBody}>
                      <div className={styles.priceRow}>
                        <span className={styles.priceLabel}>Precio de Compra:</span>
                        {isEditing ? (
                          <div className={styles.priceEditRow}>
                            <input
                              type="text"
                              className={styles.priceInput}
                              value={priceInput}
                              onChange={(e) => setPriceInput(e.target.value)}
                              placeholder="0.00"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSavePrice(bs.supplierId);
                                if (e.key === 'Escape') handleCancelEditPrice();
                              }}
                              autoFocus
                            />
                            <button
                              type="button"
                              className={styles.priceSaveBtn}
                              onClick={() => handleSavePrice(bs.supplierId)}
                            >
                              <i className="fa-solid fa-check"></i>
                            </button>
                            <button
                              type="button"
                              className={styles.priceCancelBtn}
                              onClick={handleCancelEditPrice}
                            >
                              <i className="fa-solid fa-xmark"></i>
                            </button>
                          </div>
                        ) : (
                          <span
                            className={styles.priceValue}
                            onClick={() => handleStartEditPrice(bs.supplierId, supplierPrice?.purchasePrice)}
                            style={{ cursor: 'pointer' }}
                            title="Click para editar"
                          >
                            {hasPrice ? `$${supplierPrice.purchasePrice.toFixed(2)}` : 'Sin precio'}
                            <i className="fa-solid fa-pencil" style={{ marginLeft: '4px', fontSize: '10px', opacity: 0.5 }}></i>
                          </span>
                        )}
                      </div>
                      
                      {isActive && hasPrice && (
                        <>
                          <div className={styles.divider}></div>
                          <div className={styles.priceRow}>
                            <span className={styles.priceLabel}>
                              Precio de Venta:
                              <span className={styles.priceHint}>
                                (con margen + IVA)
                              </span>
                            </span>
                            <span className={`${styles.priceValue} ${styles.salePriceValue}`}>
                              ${calculatedSalePrice?.toFixed(2) || '0.00'}
                            </span>
                          </div>
                        </>
                      )}
                      
                      {!isActive && hasPrice && (
                        <button
                          type="button"
                          className={styles.setActiveBtn}
                          onClick={() => handleSupplierChange(bs.supplierId)}
                        >
                          Establecer como activo
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            
            {orphanActiveSupplier && (
              <div className={styles.warningMessage}>
                <i className="fa-solid fa-triangle-exclamation"></i>
                <span>
                  El proveedor activo actual (
                  <b>{orphanActiveSupplier.razonSocial || `ID ${activeSupplierId}`}</b>) no está
                  asociado a la marca. Asigná un proveedor de la lista o corregí la marca.
                </span>
              </div>
            )}

            {!activeSupplierId && supplierPrices.some(sp => sp.purchasePrice != null) && (
              <div className={styles.warningMessage}>
                <i className="fa-solid fa-info-circle"></i>
                <span>Seleccioná un proveedor activo para calcular el precio de venta</span>
              </div>
            )}
          </div>
        ) : (
          <div className={styles.supplierPricingSection}>
            <div className={styles.sectionHeader}>
              <i className="fa-solid fa-truck"></i>
              <span>Este producto no tiene proveedores asociados a la marca</span>
            </div>
          </div>
        )}
        <div>
          <label>Descripción</label>
          <CustomInput
            readOnly={false}
            name="description"
            type="text"
            width="large"
            placeholder="Artículo"
            icon="fa-solid fa-id-card"
            validate={{ required: true }}
          />
        </div>
        <div style={{ marginBottom: '10px' }}>
          <ProtectedComponent listAccesss={[1, 2, 5, 6]}>
            <FileInput
              selectedFiles={files.selectedFiles}
              setSelectedFiles={files.setSelectedFiles}
            />
          </ProtectedComponent>
        </div>
        <div className={styles.buttoContainer}>
          <Button
            onClick={methods.handleSubmit(update)}
            type="button"
            style={{
              backgroundColor: '#673ab7',
              border: '1px solid #673ab7',
              height: '35px',
              width: '100px',
              marginLeft: '10px',
            }}
          >
            {!false ? (
              'Actualizar'
            ) : (
              <Spinner animation="border" variant="light" size="sm" />
            )}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
export default EditProduct;

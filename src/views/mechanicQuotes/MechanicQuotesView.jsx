import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Drawer, Empty, Pagination, Spin, Tag, message } from 'antd';
import styles from './mechanicQuotes.module.css';
import {
  downloadAdminMechanicQuotePdf,
  getAdminMechanicQuoteById,
  getAdminMechanicsList,
  searchAdminMechanicQuotes,
} from '../../request/mechanicQuotesRequest';

const apiUrl = import.meta.env.VITE_API_URL;

const arsFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
});

const formatCurrency = (v) => arsFormatter.format(Number(v || 0));

const formatDate = (iso, withTime = false) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return withTime
    ? d.toLocaleString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : d.toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
};

const STATUS_META = {
  Draft: { label: 'Borrador', color: 'default' },
  Sent: { label: 'Enviado', color: 'blue' },
  Approved: { label: 'Aprobado', color: 'green' },
  Confirmed: { label: 'Confirmado', color: 'cyan' },
  Rejected: { label: 'Rechazado', color: 'red' },
  Ordered: { label: 'Pedido realizado', color: 'purple' },
  Expired: { label: 'Vencido', color: 'orange' },
};

const ITEM_TYPE_LABEL = {
  EcommerceProduct: { label: 'Catálogo Tauro', color: 'geekblue' },
  MechanicStock: { label: 'Stock Taller', color: 'cyan' },
  ManualLabor: { label: 'Mano de Obra', color: 'gold' },
  ManualPart: { label: 'Repuesto Manual', color: 'default' },
};

function MechanicQuotesView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mechanics, setMechanics] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [kpis, setKpis] = useState({
    totalQuotes: 0,
    totalAmount: 0,
    partsAmount: 0,
    confirmedCount: 0,
    orderedCount: 0,
    conversionRate: 0,
  });
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(false);

  // Filtros
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [mechanicClientId, setMechanicClientId] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [hasOrder, setHasOrder] = useState('');

  // Drawer detalle
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    getAdminMechanicsList()
      .then((res) => setMechanics(Array.isArray(res) ? res : []))
      .catch(() => {});
  }, []);

  const loadQuotes = async () => {
    setLoading(true);
    try {
      const payload = {
        page,
        pageSize,
        search: searchTerm || null,
        mechanicClientId: mechanicClientId ? Number(mechanicClientId) : null,
        status: status || null,
        dateFrom: dateFrom ? new Date(`${dateFrom}T00:00:00`).toISOString() : null,
        dateTo: dateTo ? new Date(`${dateTo}T23:59:59`).toISOString() : null,
        hasOrder:
          hasOrder === 'true' ? true : hasOrder === 'false' ? false : null,
      };
      const res = await searchAdminMechanicQuotes(payload);
      setQuotes(res.list || []);
      setTotalRows(res.totalRows || 0);
      if (res.kpis) setKpis(res.kpis);
    } catch (err) {
      message.error(
        err?.response?.data?.message || 'Error al cargar los presupuestos de mecánicos'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuotes();
  }, [page, pageSize, searchTerm, mechanicClientId, status, dateFrom, dateTo, hasOrder]);

  const handleOpenDetail = async (id) => {
    setDrawerOpen(true);
    setDetail(null);
    setDetailLoading(true);
    try {
      const data = await getAdminMechanicQuoteById(id);
      setDetail(data);
    } catch (err) {
      message.error(
        err?.response?.data?.message || 'No se pudo cargar el detalle del presupuesto'
      );
      setDrawerOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDownloadPdf = async (id, quoteNumber, plate) => {
    setDownloadingId(id);
    try {
      await downloadAdminMechanicQuotePdf(
        id,
        `Presupuesto-${quoteNumber || id}-${plate || 'taller'}.pdf`
      );
    } catch (err) {
      message.error(
        err?.response?.data?.message || 'No se pudo descargar el PDF del presupuesto'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchTerm('');
    setMechanicClientId('');
    setStatus('');
    setDateFrom('');
    setDateTo('');
    setHasOrder('');
    setPage(1);
  };

  const resolveLogoUrl = (logoUrl) => {
    if (!logoUrl) return null;
    if (logoUrl.startsWith('http://') || logoUrl.startsWith('https://')) return logoUrl;
    return `${apiUrl}${logoUrl.startsWith('/') ? '' : '/'}${logoUrl}`;
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.formTitle}>Presupuestos de Mecánicos</h2>
          <p className={styles.subTitle}>
            Supervisá los presupuestos generados por los talleres, repuestos cotizados y pedidos vinculados.
          </p>
        </div>
        <Button onClick={() => navigate('/vehiculos/historial')}>
          <i className="fa-solid fa-car-side" style={{ marginRight: 6 }} />
          Historial de Vehículos
        </Button>
      </div>

      {/* KPIs */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>Total Presupuestos</div>
          <div className={styles.kpiValue}>{kpis.totalQuotes}</div>
          <div className={styles.kpiSub}>Según filtros aplicados</div>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>Monto Total Presupuestado</div>
          <div className={styles.kpiValue}>{formatCurrency(kpis.totalAmount)}</div>
          <div className={styles.kpiSub}>Repuestos + Mano de Obra</div>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>Repuestos / Stock</div>
          <div className={styles.kpiValue}>{formatCurrency(kpis.partsAmount)}</div>
          <div className={styles.kpiSub}>Subtotal repuestos</div>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>Confirmados por el Taller</div>
          <div className={styles.kpiValue}>{kpis.confirmedCount}</div>
          <div className={styles.kpiSub}>Ingresan al historial del vehículo</div>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>Convertidos a Pedido</div>
          <div className={styles.kpiValue}>{kpis.orderedCount}</div>
          <div className={styles.kpiSub}>
            Tasa de conversión: {Number(kpis.conversionRate || 0).toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className={styles.filterCard}>
        <div className={styles.filterGrid}>
          <div className={styles.filterGroup} style={{ gridColumn: 'span 2' }}>
            <label className={styles.filterLabel}>
              Buscar (N° presupuesto, cliente, DNI, patente, vehículo)
            </label>
            <input
              type="text"
              className={styles.filterInput}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ej: PRES-0001, AB123CD, Juan Pérez..."
            />
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Taller / Mecánico</label>
            <select
              className={styles.filterSelect}
              value={mechanicClientId}
              onChange={(e) => {
                setMechanicClientId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todos los talleres</option>
              {mechanics.map((m) => (
                <option key={m.clientId} value={m.clientId}>
                  {m.workshopName || m.razonSocial} ({m.cuit})
                </option>
              ))}
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Estado</label>
            <select
              className={styles.filterSelect}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todos</option>
              {Object.entries(STATUS_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Pedido en Tauro</label>
            <select
              className={styles.filterSelect}
              value={hasOrder}
              onChange={(e) => {
                setHasOrder(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Todos</option>
              <option value="true">Con pedido generado</option>
              <option value="false">Sin pedido generado</option>
            </select>
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Desde</label>
            <input
              type="date"
              className={styles.filterInput}
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className={styles.filterGroup}>
            <label className={styles.filterLabel}>Hasta</label>
            <input
              type="date"
              className={styles.filterInput}
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className={styles.filterGroup}>
            <Button onClick={handleResetFilters} style={{ height: 38 }}>
              Limpiar filtros
            </Button>
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className={styles.tableCard}>
        {loading ? (
          <div style={{ padding: '50px 0', textAlign: 'center' }}>
            <Spin size="large" />
          </div>
        ) : quotes.length === 0 ? (
          <Empty description="No se encontraron presupuestos de mecánicos para los filtros seleccionados" />
        ) : (
          <>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>N° Presupuesto</th>
                    <th>Fecha</th>
                    <th>Taller / Mecánico</th>
                    <th>Cliente</th>
                    <th>Vehículo / Patente</th>
                    <th>Estado</th>
                    <th style={{ textAlign: 'right' }}>Repuestos / M.O.</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                    <th>Pedido Tauro</th>
                    <th style={{ textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {quotes.map((q) => {
                    const st = STATUS_META[q.status] || { label: q.status, color: 'default' };
                    return (
                      <tr key={q.id}>
                        <td>
                          <strong style={{ fontFamily: 'monospace', color: '#111827' }}>
                            {q.quoteNumber}
                          </strong>
                        </td>
                        <td>{formatDate(q.issueDate)}</td>
                        <td>
                          <div style={{ fontWeight: 600, color: '#111827' }}>{q.workshopName}</div>
                        </td>
                        <td>
                          <div>{q.customerName}</div>
                          <div style={{ fontSize: 11, color: '#6b7280' }}>
                            {q.customerDni ? `DNI ${q.customerDni}` : ''}
                            {q.customerPhone ? ` · ${q.customerPhone}` : ''}
                          </div>
                        </td>
                        <td>
                          <div style={{ marginBottom: 4 }}>
                            <button
                              type="button"
                              className={styles.plateLink}
                              title="Ver historial clínico de este vehículo"
                              onClick={() =>
                                navigate(
                                  `/vehiculos/historial/${encodeURIComponent(
                                    q.vehiclePlateNormalized || q.vehiclePlate
                                  )}`
                                )
                              }
                            >
                              {q.vehiclePlate}
                            </button>
                          </div>
                          <div style={{ fontSize: 12, color: '#4b5563' }}>
                            {q.vehicleBrand} {q.vehicleModel} {q.vehicleYear || ''}
                          </div>
                        </td>
                        <td>
                          <Tag color={st.color}>{st.label}</Tag>
                          {q.isConfirmed && (
                            <div style={{ marginTop: 4 }}>
                              <Tag color="cyan">
                                Confirmado {formatCurrency(q.confirmedAmount || 0)}
                              </Tag>
                            </div>
                          )}
                        </td>
                        <td style={{ textAlign: 'right', fontSize: 12 }}>
                          <div>Rep: {formatCurrency(q.partsSubtotal)}</div>
                          <div style={{ color: '#6b7280' }}>
                            M.O: {formatCurrency(q.laborSubtotal)}
                          </div>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: '#111827' }}>
                          {formatCurrency(q.total)}
                        </td>
                        <td>
                          {q.purchaseOrderNumber ? (
                            <Tag color="purple">{q.purchaseOrderNumber}</Tag>
                          ) : (
                            <span style={{ color: '#9ca3af', fontSize: 12 }}>—</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <Button
                            size="small"
                            type="primary"
                            style={{ marginRight: 6 }}
                            onClick={() => handleOpenDetail(q.id)}
                          >
                            Ver detalle
                          </Button>
                          <Button
                            size="small"
                            loading={downloadingId === q.id}
                            onClick={() =>
                              handleDownloadPdf(q.id, q.quoteNumber, q.vehiclePlateNormalized)
                            }
                          >
                            PDF
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className={styles.paginationRow}>
              <span style={{ fontSize: 12, color: '#6b7280' }}>
                Mostrando {quotes.length} de {totalRows} presupuestos
              </span>
              <Pagination
                current={page}
                pageSize={pageSize}
                total={totalRows}
                showSizeChanger
                pageSizeOptions={['10', '15', '25', '50']}
                onChange={(nextPage, nextSize) => {
                  setPage(nextPage);
                  if (nextSize !== pageSize) {
                    setPageSize(nextSize);
                    setPage(1);
                  }
                }}
              />
            </div>
          </>
        )}
      </div>

      {/* Drawer de Detalle */}
      <Drawer
        title={
          detail
            ? `Presupuesto ${detail.quoteNumber}`
            : 'Detalle de presupuesto'
        }
        placement="right"
        width={760}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={
          detail && (
            <Button
              type="primary"
              loading={downloadingId === detail.id}
              onClick={() =>
                handleDownloadPdf(
                  detail.id,
                  detail.quoteNumber,
                  detail.vehiclePlateNormalized
                )
              }
            >
              Descargar PDF
            </Button>
          )
        }
      >
        {detailLoading ? (
          <div style={{ padding: '60px 0', textAlign: 'center' }}>
            <Spin size="large" />
          </div>
        ) : !detail ? null : (
          <div>
            {/* Workshop */}
            <div className={styles.drawerSection}>
              <div className={styles.workshopHeader}>
                {resolveLogoUrl(detail.workshopProfile?.logoUrl) && (
                  <img
                    src={resolveLogoUrl(detail.workshopProfile?.logoUrl)}
                    alt="Logo taller"
                    className={styles.workshopLogo}
                  />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>
                    {detail.workshopProfile?.workshopName || 'Taller'}
                  </div>
                  <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>
                    {[
                      detail.workshopProfile?.cuit && `CUIT: ${detail.workshopProfile.cuit}`,
                      detail.workshopProfile?.phone && `Tel: ${detail.workshopProfile.phone}`,
                      detail.workshopProfile?.address,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
                <Tag color={(STATUS_META[detail.status] || { color: 'default' }).color}>
                  {(STATUS_META[detail.status] || { label: detail.status }).label}
                </Tag>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: 12, color: '#4b5563' }}>
                <span>
                  <strong>Emisión:</strong> {formatDate(detail.issueDate, true)}
                </span>
                <span>
                  <strong>Válido hasta:</strong> {formatDate(detail.validUntil)}
                </span>
                {detail.sentToEmail && (
                  <span>
                    <strong>Enviado a:</strong> {detail.sentToEmail} ({formatDate(detail.sentByEmailAt)})
                  </span>
                )}
                {detail.purchaseOrderNumber && (
                  <span>
                    <strong>Pedido Tauro:</strong>{' '}
                    <Tag color="purple">{detail.purchaseOrderNumber}</Tag>
                    {detail.purchaseOrderStatus ? ` (${detail.purchaseOrderStatus})` : ''}
                  </span>
                )}
                {detail.isConfirmed && (
                  <span>
                    <strong>Confirmado:</strong>{' '}
                    <Tag color="cyan">
                      {formatCurrency(detail.confirmedAmount || 0)}
                    </Tag>
                    {detail.confirmedAmountBasis === 'Total'
                      ? ' (total del presupuesto)'
                      : ' (solo mano de obra)'}
                    {detail.confirmedAt ? ` · ${formatDate(detail.confirmedAt, true)}` : ''}
                  </span>
                )}
              </div>
            </div>

            {/* Cliente y Vehículo */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div className={styles.drawerSection} style={{ marginBottom: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>
                  Cliente Final
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>
                  {detail.customerFirstName} {detail.customerLastName}
                </div>
                <div style={{ fontSize: 12, color: '#4b5563', marginTop: 4 }}>
                  <div>DNI: {detail.customerDni}</div>
                  <div>Teléfono: {detail.customerPhone}</div>
                  {detail.customerEmail && <div>Email: {detail.customerEmail}</div>}
                </div>
              </div>

              <div className={styles.drawerSection} style={{ marginBottom: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>
                    Vehículo
                  </span>
                  <Button
                    size="small"
                    type="link"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate(
                        `/vehiculos/historial/${encodeURIComponent(
                          detail.vehiclePlateNormalized || detail.vehiclePlate
                        )}`
                      );
                    }}
                  >
                    Ver historial del vehículo →
                  </Button>
                </div>
                <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className={styles.plateLink}>{detail.vehiclePlate}</span>
                  <strong style={{ fontSize: 14 }}>
                    {detail.vehicleBrand} {detail.vehicleModel} {detail.vehicleYear || ''}
                  </strong>
                </div>
                <div style={{ fontSize: 12, color: '#4b5563', marginTop: 6 }}>
                  Kilometraje:{' '}
                  {detail.vehicleMileage != null
                    ? `${detail.vehicleMileage.toLocaleString('es-AR')} km`
                    : 'No informado'}
                </div>
              </div>
            </div>

            {/* Diagnóstico y Observaciones */}
            {(detail.diagnosis || detail.observations || detail.internalNotes) && (
              <div className={styles.drawerSection}>
                {detail.diagnosis && (
                  <div className={styles.diagnosisBox}>
                    <strong>Diagnóstico: </strong>
                    {detail.diagnosis}
                  </div>
                )}
                {detail.observations && (
                  <p style={{ margin: '10px 0 0', fontSize: 13, color: '#374151' }}>
                    <strong>Observaciones: </strong>
                    {detail.observations}
                  </p>
                )}
                {detail.internalNotes && (
                  <p style={{ margin: '8px 0 0', fontSize: 12, color: '#6b7280' }}>
                    <strong>Notas internas del taller: </strong>
                    {detail.internalNotes}
                  </p>
                )}
              </div>
            )}

            {/* Items */}
            <div className={styles.drawerSection}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#111827', marginBottom: 8 }}>
                Detalle de ítems ({detail.items?.length || 0})
              </div>
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Tipo</th>
                      <th>Código / Marca</th>
                      <th>Descripción</th>
                      <th style={{ textAlign: 'center' }}>Cant.</th>
                      <th style={{ textAlign: 'right' }}>P. Unit.</th>
                      <th style={{ textAlign: 'right' }}>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(detail.items || []).map((it) => {
                      const typeInfo = ITEM_TYPE_LABEL[it.itemType] || {
                        label: it.itemType,
                        color: 'default',
                      };
                      return (
                        <tr key={it.id}>
                          <td>
                            <Tag color={typeInfo.color}>{typeInfo.label}</Tag>
                          </td>
                          <td style={{ fontSize: 12 }}>
                            <div style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                              {it.code || '—'}
                            </div>
                            {it.brandName && (
                              <div style={{ color: '#6b7280', fontSize: 11 }}>{it.brandName}</div>
                            )}
                          </td>
                          <td>{it.description}</td>
                          <td style={{ textAlign: 'center' }}>{it.quantity}</td>
                          <td style={{ textAlign: 'right' }}>{formatCurrency(it.unitPrice)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 600 }}>
                            {formatCurrency(it.subtotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  marginTop: 14,
                  borderTop: '1px solid #eaeaea',
                  paddingTop: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: 4,
                  fontSize: 13,
                }}
              >
                <div>
                  Subtotal Repuestos: <strong>{formatCurrency(detail.partsSubtotal)}</strong>
                </div>
                <div>
                  Subtotal Mano de Obra: <strong>{formatCurrency(detail.laborSubtotal)}</strong>
                </div>
                {Number(detail.discountAmount || 0) > 0 && (
                  <div style={{ color: '#059669' }}>
                    Descuento: <strong>-{formatCurrency(detail.discountAmount)}</strong>
                  </div>
                )}
                <div style={{ fontSize: 17, fontWeight: 800, color: '#111827', marginTop: 4 }}>
                  Total: {formatCurrency(detail.total)}
                </div>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

export default MechanicQuotesView;

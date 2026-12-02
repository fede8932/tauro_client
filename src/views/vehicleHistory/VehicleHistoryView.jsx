import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Empty, Pagination, Spin, Tag, message } from 'antd';
import styles from './vehicleHistory.module.css';
import {
  downloadAdminMechanicQuotePdf,
  getAdminMechanicsList,
} from '../../request/mechanicQuotesRequest';
import {
  addAdminVehicleNote,
  getAdminVehicleHistoryByPlate,
  searchAdminVehicles,
} from '../../request/vehicleHistoryRequest';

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

function VehicleHistoryView() {
  const { plate: routePlate } = useParams();
  const navigate = useNavigate();

  // Modo listado
  const [mechanics, setMechanics] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [totalRows, setTotalRows] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingList, setLoadingList] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [mechanicClientId, setMechanicClientId] = useState('');

  // Modo historial consolidado por patente
  const [history, setHistory] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState('all'); // all | quotes | notes
  const [noteContent, setNoteContent] = useState('');
  const [noteMileage, setNoteMileage] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    getAdminMechanicsList()
      .then((res) => setMechanics(Array.isArray(res) ? res : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (routePlate) return;
    let cancelled = false;
    setLoadingList(true);
    searchAdminVehicles({
      page,
      pageSize: 12,
      search: searchTerm || null,
      mechanicClientId: mechanicClientId ? Number(mechanicClientId) : null,
    })
      .then((res) => {
        if (cancelled) return;
        setVehicles(res.list || []);
        setTotalRows(res.totalRows || 0);
      })
      .catch((err) => {
        if (!cancelled) {
          message.error(
            err?.response?.data?.message || 'Error al buscar vehículos'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });
    return () => {
      cancelled = true;
    };
  }, [routePlate, page, searchTerm, mechanicClientId]);

  useEffect(() => {
    if (!routePlate) {
      setHistory(null);
      return;
    }
    let cancelled = false;
    setLoadingHistory(true);
    getAdminVehicleHistoryByPlate(routePlate)
      .then((res) => {
        if (cancelled) return;
        setHistory(res);
        setNoteMileage(
          res?.latestMileage != null ? String(res.latestMileage) : ''
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setHistory(null);
          message.error(
            err?.response?.data?.message ||
              `No se encontró historial para la patente ${routePlate}`
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });
    return () => {
      cancelled = true;
    };
  }, [routePlate]);

  const timeline = useMemo(() => {
    if (!history) return [];
    const items = [];
    if (timelineFilter === 'all' || timelineFilter === 'quotes') {
      (history.quotes || []).forEach((q) =>
        items.push({ kind: 'quote', date: q.issueDate, data: q })
      );
    }
    if (timelineFilter === 'all' || timelineFilter === 'notes') {
      (history.notes || []).forEach((n) =>
        items.push({ kind: 'note', date: n.createdAt, data: n })
      );
    }
    return items.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [history, timelineFilter]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!history?.primaryVehicleId) return;
    if (!noteContent.trim()) {
      message.warning('Escribí una anotación técnica');
      return;
    }
    setSavingNote(true);
    try {
      const created = await addAdminVehicleNote(history.primaryVehicleId, {
        content: noteContent.trim(),
        mileage: noteMileage.trim() ? Number(noteMileage) : null,
      });
      setHistory((prev) =>
        prev
          ? {
              ...prev,
              latestMileage: created.mileage ?? prev.latestMileage,
              notes: [created, ...(prev.notes || [])],
            }
          : prev
      );
      setNoteContent('');
      message.success('Nota interna agregada al historial del vehículo');
    } catch (err) {
      message.error(
        err?.response?.data?.message || 'No se pudo guardar la nota'
      );
    } finally {
      setSavingNote(false);
    }
  };

  const handleDownloadPdf = async (q) => {
    setDownloadingId(q.id);
    try {
      await downloadAdminMechanicQuotePdf(
        q.id,
        `Presupuesto-${q.quoteNumber}-${history?.plateNormalized || 'vehiculo'}.pdf`
      );
    } catch (err) {
      message.error(
        err?.response?.data?.message || 'No se pudo descargar el PDF'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.formTitle}>
            {routePlate
              ? `Historial Consolidado · ${history?.plate || routePlate}`
              : 'Historial de Vehículos'}
          </h2>
          <p className={styles.subTitle}>
            {routePlate
              ? 'Vista consolidada multi-taller por patente con diagnósticos, presupuestos confirmados y anotaciones técnicas.'
              : 'Buscá por patente, marca, modelo o taller para consultar el historial técnico completo (solo presupuestos confirmados por el taller).'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {routePlate && (
            <Button onClick={() => navigate('/vehiculos/historial')}>
              ← Volver al buscador
            </Button>
          )}
          <Button onClick={() => navigate('/presupuestos/mecanicos')}>
            Presupuestos de Mecánicos
          </Button>
        </div>
      </div>

      {/* MODO LISTADO */}
      {!routePlate && (
        <>
          <div className={styles.filterCard}>
            <div className={styles.filterGrid}>
              <div className={styles.filterGroup} style={{ gridColumn: 'span 2' }}>
                <label className={styles.filterLabel}>
                  Buscar por patente, marca, modelo o cliente
                </label>
                <input
                  type="text"
                  className={styles.filterInput}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Ej: AB123CD, Gol Trend, Toyota, Juan Pérez..."
                />
              </div>

              <div className={styles.filterGroup}>
                <label className={styles.filterLabel}>Filtrar por taller</label>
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
                      {m.workshopName || m.razonSocial}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.filterGroup}>
                <Button
                  style={{ height: 38 }}
                  onClick={() => {
                    setSearchInput('');
                    setSearchTerm('');
                    setMechanicClientId('');
                    setPage(1);
                  }}
                >
                  Limpiar
                </Button>
              </div>
            </div>
          </div>

          {loadingList ? (
            <div style={{ padding: '60px 0', textAlign: 'center' }}>
              <Spin size="large" />
            </div>
          ) : vehicles.length === 0 ? (
            <div className={styles.panelCard}>
              <Empty description="No se encontraron vehículos registrados" />
            </div>
          ) : (
            <>
              <div className={styles.vehicleGrid}>
                {vehicles.map((v) => (
                  <div
                    key={v.plateNormalized || v.primaryVehicleId}
                    className={styles.vehicleCard}
                    onClick={() =>
                      navigate(
                        `/vehiculos/historial/${encodeURIComponent(
                          v.plateNormalized || v.plate
                        )}`
                      )
                    }
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <span className={styles.plateBadge}>{v.plate}</span>
                        <Tag color="purple">{v.quotesCount} presup.</Tag>
                      </div>
                      <h4 style={{ margin: '12px 0 4px', fontSize: 16, fontWeight: 700 }}>
                        {v.brand} {v.model} {v.year ? `(${v.year})` : ''}
                      </h4>
                      {v.lastCustomerName && (
                        <div style={{ fontSize: 12, color: '#4b5563' }}>
                          Último titular: <strong>{v.lastCustomerName}</strong>
                        </div>
                      )}
                      {v.workshops?.length > 0 && (
                        <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {v.workshops.map((w) => (
                            <Tag key={w} color="blue" style={{ marginRight: 0 }}>
                              {w}
                            </Tag>
                          ))}
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: 14,
                        paddingTop: 10,
                        borderTop: '1px solid #f1f1f1',
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        color: '#6b7280',
                      }}
                    >
                      <span>
                        {v.latestMileage != null
                          ? `${v.latestMileage.toLocaleString('es-AR')} km`
                          : 'Km s/d'}{' '}
                        · {v.notesCount} nota{v.notesCount === 1 ? '' : 's'}
                      </span>
                      <strong>{formatDate(v.lastVisitDate)}</strong>
                    </div>
                  </div>
                ))}
              </div>

              {totalRows > 12 && (
                <div className={styles.paginationRow}>
                  <span style={{ fontSize: 12, color: '#6b7280' }}>
                    {totalRows} vehículos encontrados
                  </span>
                  <Pagination
                    current={page}
                    pageSize={12}
                    total={totalRows}
                    onChange={(nextPage) => setPage(nextPage)}
                  />
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* MODO DETALLE POR PATENTE */}
      {routePlate && (
        <>
          {loadingHistory ? (
            <div style={{ padding: '60px 0', textAlign: 'center' }}>
              <Spin size="large" />
            </div>
          ) : !history ? (
            <div className={styles.panelCard}>
              <Empty description={`No hay historial registrado para la patente ${routePlate}`} />
            </div>
          ) : (
            <div className={styles.historyLayout}>
              {/* Columna Izquierda: Ficha + Form Nota Interna */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className={styles.panelCard}>
                  <span className={styles.plateBadge}>{history.plate}</span>
                  <h3 style={{ margin: '12px 0 4px', fontSize: 18, fontWeight: 700 }}>
                    {history.brand} {history.model} {history.year ? `(${history.year})` : ''}
                  </h3>
                  <div style={{ fontSize: 13, color: '#4b5563', marginBottom: 10 }}>
                    Último kilometraje:{' '}
                    <strong>
                      {history.latestMileage != null
                        ? `${history.latestMileage.toLocaleString('es-AR')} km`
                        : 'No informado'}
                    </strong>
                  </div>

                  <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', marginBottom: 6 }}>
                    Talleres intervinientes ({history.workshops?.length || 0}):
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {(history.workshops || []).map((w) => (
                      <Tag key={w} color="blue" style={{ marginRight: 0 }}>
                        {w}
                      </Tag>
                    ))}
                  </div>
                </div>

                <form onSubmit={handleAddNote} className={styles.panelCard}>
                  <h4 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700 }}>
                    Agregar anotación administrativa
                  </h4>
                  <p style={{ margin: '0 0 12px', fontSize: 12, color: '#6b7280' }}>
                    Registrá seguimiento comercial, garantías o comentarios técnicos internos sobre este vehículo.
                  </p>
                  <div style={{ marginBottom: 10 }}>
                    <label className={styles.filterLabel}>Kilometraje (opcional)</label>
                    <input
                      type="number"
                      min={0}
                      className={styles.filterInput}
                      style={{ width: '100%' }}
                      value={noteMileage}
                      onChange={(e) => setNoteMileage(e.target.value)}
                      placeholder="Ej: 125000"
                    />
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <label className={styles.filterLabel}>Anotación *</label>
                    <textarea
                      rows={4}
                      required
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder="Escribí una nota u observación..."
                      style={{
                        width: '100%',
                        border: '1px solid #d4d4d4',
                        borderRadius: 8,
                        padding: 10,
                        fontSize: 13,
                      }}
                    />
                  </div>
                  <Button
                    type="primary"
                    htmlType="submit"
                    loading={savingNote}
                    block
                  >
                    Guardar nota
                  </Button>
                </form>
              </div>

              {/* Columna Derecha: Timeline Consolidado */}
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                    Línea de tiempo ({timeline.length})
                  </h3>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[
                      { id: 'all', label: 'Todo' },
                      { id: 'quotes', label: `Presupuestos (${history.quotes?.length || 0})` },
                      { id: 'notes', label: `Notas (${history.notes?.length || 0})` },
                    ].map((t) => (
                      <Button
                        key={t.id}
                        size="small"
                        type={timelineFilter === t.id ? 'primary' : 'default'}
                        onClick={() => setTimelineFilter(t.id)}
                      >
                        {t.label}
                      </Button>
                    ))}
                  </div>
                </div>

                {timeline.length === 0 ? (
                  <div className={styles.panelCard}>
                    <Empty description="No hay eventos registrados para este filtro" />
                  </div>
                ) : (
                  timeline.map((entry, idx) =>
                    entry.kind === 'quote' ? (
                      <div
                        key={`q-${entry.data.id}-${idx}`}
                        className={styles.timelineQuoteCard}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            flexWrap: 'wrap',
                            gap: 10,
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                              <Tag color="geekblue">PRESUPUESTO</Tag>
                              <strong style={{ fontFamily: 'monospace', fontSize: 14 }}>
                                {entry.data.quoteNumber}
                              </strong>
                              <Tag color="blue">{entry.data.workshopName}</Tag>
                              <Tag color={(STATUS_META[entry.data.status] || { color: 'default' }).color}>
                                {(STATUS_META[entry.data.status] || { label: entry.data.status }).label}
                              </Tag>
                              {entry.data.isConfirmed && <Tag color="cyan">Confirmado</Tag>}
                              {entry.data.purchaseOrderNumber && (
                                <Tag color="purple">{entry.data.purchaseOrderNumber}</Tag>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                              {formatDate(entry.data.issueDate, true)}
                              {entry.data.vehicleMileage != null
                                ? ` · ${entry.data.vehicleMileage.toLocaleString('es-AR')} km`
                                : ''}
                              {entry.data.customerName ? ` · Cliente: ${entry.data.customerName}` : ''}
                              {entry.data.customerPhone ? ` (${entry.data.customerPhone})` : ''}
                            </div>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 17, fontWeight: 700, color: '#111827' }}>
                              {formatCurrency(entry.data.total)}
                            </div>
                            <div style={{ marginTop: 4, display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                              <Button
                                size="small"
                                onClick={() =>
                                  navigate(
                                    `/presupuestos/mecanicos?search=${encodeURIComponent(
                                      entry.data.quoteNumber
                                    )}`
                                  )
                                }
                              >
                                Ver en Presupuestos
                              </Button>
                              <Button
                                size="small"
                                loading={downloadingId === entry.data.id}
                                onClick={() => handleDownloadPdf(entry.data)}
                              >
                                PDF
                              </Button>
                            </div>
                          </div>
                        </div>

                        {entry.data.diagnosis && (
                          <div className={styles.diagnosisBox}>
                            <strong>Diagnóstico: </strong>
                            {entry.data.diagnosis}
                          </div>
                        )}
                        {entry.data.observations && (
                          <p style={{ margin: '8px 0 0', fontSize: 12, color: '#374151' }}>
                            <strong>Observaciones: </strong>
                            {entry.data.observations}
                          </p>
                        )}

                        {entry.data.items?.length > 0 && (
                          <table className={styles.itemsMiniTable}>
                            <thead>
                              <tr>
                                <th>Detalle</th>
                                <th style={{ textAlign: 'center' }}>Cant.</th>
                                <th style={{ textAlign: 'right' }}>Subtotal</th>
                              </tr>
                            </thead>
                            <tbody>
                              {entry.data.items.map((it, i) => (
                                <tr key={i}>
                                  <td>
                                    <strong>{it.description}</strong>
                                    {it.code ? ` (${it.code})` : ''}
                                  </td>
                                  <td style={{ textAlign: 'center' }}>{it.quantity}</td>
                                  <td style={{ textAlign: 'right', fontWeight: 600 }}>
                                    {formatCurrency(it.subtotal)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    ) : (
                      <div
                        key={`n-${entry.data.id}-${idx}`}
                        className={styles.timelineNoteCard}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: 6,
                            fontSize: 12,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <Tag color={entry.data.authorRole === 'Admin' ? 'purple' : 'cyan'}>
                              {entry.data.authorRole === 'Admin' ? 'NOTA ADMIN' : 'NOTA TALLER'}
                            </Tag>
                            <strong>{entry.data.authorName}</strong>
                            {entry.data.workshopName && (
                              <span style={{ color: '#4b5563' }}>· {entry.data.workshopName}</span>
                            )}
                            {entry.data.quoteNumber && (
                              <Tag>{entry.data.quoteNumber}</Tag>
                            )}
                          </div>
                          <span style={{ color: '#6b7280' }}>
                            {formatDate(entry.data.createdAt, true)}
                            {entry.data.mileage != null
                              ? ` · ${entry.data.mileage.toLocaleString('es-AR')} km`
                              : ''}
                          </span>
                        </div>
                        <p
                          style={{
                            margin: '8px 0 0',
                            fontSize: 13,
                            color: '#1f2937',
                            whiteSpace: 'pre-line',
                          }}
                        >
                          {entry.data.content}
                        </p>
                      </div>
                    )
                  )
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default VehicleHistoryView;

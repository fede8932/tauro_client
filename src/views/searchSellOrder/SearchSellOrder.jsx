import React, { useEffect, useState } from 'react';
import styles from './searchSellOrder.module.css';
import SearchOrderContainer from '../../containers/SearchOrderContainer';
import { Button, Select } from 'semantic-ui-react';
import { useDispatch, useSelector } from 'react-redux';
import { sellOrderButtonConfirm, sellOrderButtonUnif } from '../../utils';
import Swal from 'sweetalert2';
import {
  confirmSelectSellOrderRequest,
  unificSelectSellOrderRequest,
} from '../../redux/searchOrders';
import { setFilterSellOrder } from '../../redux/filtersSellOrder';

const NewButton = (props) => {
  const { text, color, use } = props;
  const [confirm, setConfirm] = useState(false);
  const [conUnif, setUnif] = useState(false);
  const dispatch = useDispatch();

  const { data } = useSelector((state) => state.searchOrders);

  const onAllConfirm = () => {
    
    Swal.fire({
      title: 'Estas seguro?',
      text: 'Vas a confirmas las ordenes seleccionadas',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Confirmar',
    }).then((result) => {
      if (result.isConfirmed) {
        const send = { orderIdList: [] };
        data.list.map((item) => {
          if (item.marc) {
            send.orderIdList.push(item.id);
          }
        });
        dispatch(confirmSelectSellOrderRequest(send)).then((res) => {
          // console.log(res);
          if (res?.error) {
            Swal.fire({
              icon: 'error',
              title: 'Error...',
              text: `${res.error?.message}`,
              showConfirmButton: false, // Oculta el botón "OK"
              timer: 2500,
            });
          } else {
            Swal.fire({
              title: 'Confirmado',
              text: 'Las ventas se confirmaron de manera exitosa',
              icon: 'success',
              showConfirmButton: false, // Oculta el botón "OK"
              timer: 1000,
            });
          }
        });
      }
    });
  };

  const onAllUnif = () => {
    Swal.fire({
      title: 'Estas seguro?',
      text: 'Vas a unificar las ordenes seleccionadas',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Confirmar',
    }).then((result) => {
      if (result.isConfirmed) {
        const send = { orderIdList: [] };
        data.list.map((item) => {
          if (item.marc) {
            send.orderIdList.push(item.id);
          }
        });
        dispatch(unificSelectSellOrderRequest(send)).then((res) => {
          // console.log(res);
          if (res?.error) {
            console.log(res);
            Swal.fire({
              icon: 'error',
              title: 'Error...',
              text: `${res.error?.message}`,
              showConfirmButton: false, // Oculta el botón "OK"
              timer: 2500,
            });
          } else {
            Swal.fire({
              title: 'Confirmado',
              text: 'Las ordenes se unificaron',
              icon: 'success',
              showConfirmButton: false, // Oculta el botón "OK"
              timer: 1000,
            });
          }
        });
      }
    });
  };

  useEffect(() => {
    setConfirm(sellOrderButtonConfirm(data?.list));
    setUnif(sellOrderButtonUnif(data?.list));
  }, [data.list]);

  return (
    <Button
      onClick={use == 'confirm' ? onAllConfirm : onAllUnif}
      disabled={use == 'confirm' ? !confirm : !conUnif}
      color={color}
    >
      {text}
    </Button>
  );
};

const STATUS_OPTIONS = [
  { key: 'all', value: 'all', text: 'Todos' },
  { key: 'Open', value: 'Open', text: 'Abierta' },
  { key: 'Paid', value: 'Paid', text: 'Pagada' },
  { key: 'Confirm', value: 'Confirm', text: 'Confirmada' },
  { key: 'Sent', value: 'Sent', text: 'Facturado' },
  { key: 'Cancel', value: 'Cancel', text: 'Cancelada' },
];

function SearchSellOrder() {
  const filterSellOrder = useSelector((state) => state.filterSellOrder);

  // console.log(filterSellOrder);
  const dispatch = useDispatch();

  const handleStatusChange = (e, { value }) => {
    dispatch(setFilterSellOrder({ name: 'page', value: 1 }));
    dispatch(setFilterSellOrder({ name: 'status', value }));
  };

  return (
    <div className={styles.addUserContainer}>
      <h6 className={styles.formTitle}>Buscador de ordenes de venta</h6>
      <div style={{ marginTop: '50px' }}>
        <div className={styles.buttonContainer}>
          <div className={styles.statusFilter}>
            <span className={styles.statusFilterLabel}>Estado:</span>
            <Select
              value={filterSellOrder.status || 'all'}
              options={STATUS_OPTIONS}
              onChange={handleStatusChange}
              placeholder="Estado"
            />
          </div>
          <div>
            <NewButton text="Confirmar" use="confirm" color="green" />
            <NewButton text="Unificar" use="unificar" color="teal" />
          </div>
        </div>
        <SearchOrderContainer type="Sell" />
      </div>
    </div>
  );
}

export default SearchSellOrder;

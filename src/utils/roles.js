export const MECHANIC_ROLE_ID = 8;

// Roles habilitados para operar en el panel administrativo (tauro_client):
// 1 = System, 2 = Admin, 5 = Boss/Encargado, 6 = Accounting/Contador, 7 = Operator
export const ALLOWED_PANEL_ROLES = [1, 2, 5, 6, 7];

export const isAllowedPanelRole = (rolId) =>
  ALLOWED_PANEL_ROLES.includes(Number(rolId));

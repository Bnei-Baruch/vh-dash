import axios from "axios";

export const getUserPreviousPayments = (email) => {
  return axios
    .get(`${window.APP_CONFIG.VH_API_BASE_URL}/pay/payments/all/${email}`)
    .then((res) => res.data.data);
};

// Pay-at-course-end registrations: orders in "scheduled" status, charged on StartingDate.
export const getScheduledOrders = () =>
  axios
    .get(`${window.APP_CONFIG.VH_API_BASE_URL}/pay/v2/orders`, { params: { status: "scheduled", mine: true }, timeout: 10000 }) // "Activate" waits for this
    .then((res) => res.data.data);

export const cancelScheduledOrder = (id) =>
  axios.post(`${window.APP_CONFIG.VH_API_BASE_URL}/pay/v2/order/${id}/cancel-scheduled`);

export const redirectToPayment = (paymentUrl) => {
  if (!paymentUrl) {
    console.error('No payment URL provided');
    return;
  }
  window.location.href = paymentUrl;
};

export const isMockPayment = (url) => url?.includes('mock-payment');

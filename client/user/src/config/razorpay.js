import axiosInstance from "../hooks/useAxiosInstance";

export const createOrder = async (payload) => {
  const body =
    typeof payload === "number" ? { totalPrice: payload } : payload;
  const response = await axiosInstance.post(
    "/api/user/booking/create-order",
    body
  );
  return response.data;
};

export const handlePayment = async (order,user) => {
   return new Promise((resolve, reject) => {
    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: order.amount,
      currency: order.currency,
      order_id: order.id, // Make sure this is included
      name: "Turfkaro",
      description: "Book a spot for your next adventure",

      handler: function (response) {
        if (response?.error) reject(response.error);
        else resolve(response);
      },
      modal: {
        ondismiss: function () {
          reject(new Error("Payment window closed. No payment was confirmed."));
        },
      },
      prefill: {
        name: user.name,
        email: user.email,
        contact: "",
      },

    };
    if (typeof window.Razorpay !== "function") {
      reject(new Error("Razorpay checkout could not be loaded. Please refresh and try again."));
      return;
    }
    const rzp1 = new window.Razorpay(options);
    rzp1.open();
  });
};

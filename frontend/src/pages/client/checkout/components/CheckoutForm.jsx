import OrderItem from "./OrderItem";

export default function CheckoutForm({
  cartItems,
  updateQuantity,
  deliveryMethod,
  setDeliveryMethod,
  formData,
  setFormData,
}) {
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  return (
    <div className="space-y-10">
      {/* SECTION 1: PRODUCTS */}
      <section>
        <h2 className="text-2xl font-primary mb-6">
          <span className="text-sm text-green-800 mr-3">①</span>
          Choose your pieces
        </h2>

        <div className="space-y-4">
          {cartItems.map((item) => (
            <OrderItem
              key={item.id}
              product={item}
              quantity={item.quantity}
              onQuantityChange={(newQuantity) =>
                updateQuantity(item.id, newQuantity)
              }
            />
          ))}
        </div>
      </section>

      {/* SECTION 2: CONTACT DETAILS */}
      <section>
        <h2 className="text-2xl font-primary mb-6">
          <span className="text-sm text-green-800 mr-3">②</span>
          Your contact details
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <InputField
            label="First name"
            name="first_name"
            value={formData.first_name}
            onChange={handleChange}
            required
          />

          <InputField
            label="Last name"
            name="last_name"
            value={formData.last_name}
            onChange={handleChange}
            required
          />

          <InputField
            label="Email address"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <InputField
            label="Phone number"
            name="phone"
            type="tel"
            value={formData.phone}
            onChange={handleChange}
            required
          />
        </div>
      </section>

      {/* SECTION 3: DELIVERY */}
      <section className="border-t border-gray-300 pt-8">
        <h2 className="text-2xl font-primary mb-6">
          <span className="text-sm text-green-800 mr-3">③</span>
          Delivery, your way
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">
          {/* STANDARD DELIVERY */}
          <label
            className={`border p-4 cursor-pointer ${
              deliveryMethod === "standard"
                ? "border-green-900 bg-green-900/5"
                : "border-gray-300"
            }`}
          >
            <div className="flex gap-3 items-center">
              <input
                type="radio"
                name="delivery"
                value="standard"
                checked={deliveryMethod === "standard"}
                onChange={() => setDeliveryMethod("standard")}
              />

              <span className="text-sm font-medium">Standard delivery</span>
            </div>

            <p className="text-xs text-gray-500 mt-2 ml-6">
              Shipping fee confirmed by admin
            </p>
          </label>

          {/* PICKUP */}
          <label
            className={`border p-4 cursor-pointer ${
              deliveryMethod === "pickup"
                ? "border-green-900 bg-green-900/5"
                : "border-gray-300"
            }`}
          >
            <div className="flex gap-3 items-center">
              <input
                type="radio"
                name="delivery"
                value="pickup"
                checked={deliveryMethod === "pickup"}
                onChange={() => setDeliveryMethod("pickup")}
              />

              <span className="text-sm font-medium">Studio pickup</span>
            </div>

            <p className="text-xs text-gray-500 mt-2 ml-6">
              Tangerang studio · Free
            </p>
          </label>
        </div>

        {deliveryMethod === "standard" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <InputField
                label="Street address"
                name="street_address"
                value={formData.street_address}
                onChange={handleChange}
                required
              />
            </div>

            <div className="sm:col-span-2">
              <InputField
                label="Apartment, suite, etc."
                name="apartment"
                value={formData.apartment}
                onChange={handleChange}
              />
            </div>

            <InputField
              label="City"
              name="city"
              value={formData.city}
              onChange={handleChange}
              required
            />

            <InputField
              label="State / region"
              name="state"
              value={formData.state}
              onChange={handleChange}
              required
            />

            <InputField
              label="Postal code"
              name="postal_code"
              value={formData.postal_code}
              onChange={handleChange}
              required
            />

            <div>
              <label className="block text-xs mb-2">Country *</label>

              <select
                name="country"
                value={formData.country}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800"
              >
                <option value="">Select country</option>
                <option value="Indonesia">Indonesia</option>
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">
          <div>
            <label className="block text-xs mb-2">
              Preferred dispatch date
            </label>

            <input
              type="date"
              name="preferred_dispatch_date"
              value={formData.preferred_dispatch_date}
              onChange={handleChange}
              className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800"
            />
          </div>

          <div>
            <label className="block text-xs mb-2">Need it by? (optional)</label>

            <input
              type="date"
              name="need_by_date"
              value={formData.need_by_date}
              onChange={handleChange}
              className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800"
            />
          </div>
        </div>

        <div className="bg-green-900/10 p-4 mt-6 text-xs text-secondary">
          ♧ Estimated delivery time and shipping fee will be confirmed after
          your order.
        </div>
      </section>

      {/* SECTION 4: FINISHING TOUCHES */}
      <section className="border-t border-gray-300 pt-8">
        <h2 className="text-2xl font-primary mb-6">
          <span className="text-sm text-green-800 mr-3">④</span>
          The finishing touches
        </h2>

        <label className="flex items-center gap-3 text-sm mb-6">
          <input
            type="checkbox"
            name="is_gift"
            checked={formData.is_gift}
            onChange={handleChange}
          />
          This is a gift - add a handwritten note, on us.
        </label>

        {formData.is_gift && (
          <div className="mb-6">
            <label className="block text-xs mb-2">Gift note</label>

            <textarea
              name="gift_note"
              value={formData.gift_note}
              onChange={handleChange}
              rows="3"
              placeholder="Write your handwritten gift message..."
              className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800 resize-none"
            />
          </div>
        )}

        <label className="block text-xs mb-2">Order notes (optional)</label>

        <textarea
          name="order_notes"
          value={formData.order_notes}
          onChange={handleChange}
          rows="3"
          placeholder="Any special instructions?"
          className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800 resize-none"
        />

        <label className="flex items-start gap-3 text-xs text-gray-500 mt-6">
          <input
            type="checkbox"
            name="agreed_to_terms"
            checked={formData.agreed_to_terms}
            onChange={handleChange}
            required
            className="mt-0.5"
          />
          I agree to the terms & conditions and understand that each botanical
          print is unique.
        </label>
      </section>
    </div>
  );
}

function InputField({
  label,
  name,
  type = "text",
  value,
  onChange,
  required = false,
}) {
  return (
    <div>
      <label className="block text-xs mb-2">
        {label}
        {required && " *"}
      </label>

      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800"
      />
    </div>
  );
}

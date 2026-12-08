import OrderItem from "./OrderItem";

export default function CheckoutForm({
  product,
  quantity,
  setQuantity,
  deliveryMethod,
  setDeliveryMethod,
}) {
  return (
    <div className="space-y-10">

      {/* SECTION 1: PRODUCT */}
      <section>
        <h2 className="text-2xl font-primary mb-6">
          <span className="text-sm text-green-800 mr-3">①</span>
          Choose your piece
        </h2>

        <OrderItem
          product={product}
          quantity={quantity}
          setQuantity={setQuantity}
        />
      </section>

      {/* SECTION 2: CONTACT DETAILS */}
      <section>
        <h2 className="text-2xl font-primary mb-6">
          <span className="text-sm text-green-800 mr-3">②</span>
          Your contact details
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

          <InputField label="First name" required />
          <InputField label="Last name" required />
          <InputField label="Email address" type="email" required />
          <InputField label="Phone number" type="tel" required />

        </div>
      </section>

      {/* SECTION 3: DELIVERY */}
      <section className="border-t border-gray-300 pt-8">
        <h2 className="text-2xl font-primary mb-6">
          <span className="text-sm text-green-800 mr-3">③</span>
          Delivery, your way
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">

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

              <span className="text-sm font-medium">
                Standard delivery
              </span>
            </div>

            <p className="text-xs text-gray-500 mt-2 ml-6">
              3–5 business days · $6.00
            </p>
          </label>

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

              <span className="text-sm font-medium">
                Studio pickup
              </span>
            </div>

            <p className="text-xs text-gray-500 mt-2 ml-6">
              Tangerang studio · Free
            </p>
          </label>

        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <InputField label="Street address" required />
          </div>

          <div className="sm:col-span-2">
            <InputField label="Apartment, suite, etc." />
          </div>

          <InputField label="City" required />
          <InputField label="State / region" required />
          <InputField label="Postal code" required />

          <div>
            <label className="block text-xs mb-2">
              Country *
            </label>
            <select
              required
              defaultValue=""
              className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800"
            >
              <option value="" disabled>Select country</option>
              <option value="Indonesia">Indonesia</option>
            </select>
          </div>

          <div>
            <label className="block text-xs mb-2">
              Preferred dispatch date
            </label>
            <input
              type="date"
              className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800"
            />
          </div>

          <div>
            <label className="block text-xs mb-2">
              Need it by? (optional)
            </label>
            <input
              type="date"
              className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800"
            />
          </div>
        </div>

        <div className="bg-green-900/10 p-4 mt-6 text-xs text-secondary">
          ♧ Estimated delivery time will be confirmed after your order.
        </div>
      </section>

      {/* SECTION 4: FINISHING TOUCHES */}
      <section className="border-t border-gray-300 pt-8">
        <h2 className="text-2xl font-primary mb-6">
          <span className="text-sm text-green-800 mr-3">④</span>
          The finishing touches
        </h2>

        <label className="flex items-center gap-3 text-sm mb-6">
          <input type="checkbox" />
          This is a gift - add a handwritten note, on us.
        </label>

        <label className="block text-xs mb-2">
          Order notes (optional)
        </label>

        <textarea
          rows="3"
          placeholder="Any special instructions?"
          className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800 resize-none"
        />

        <label className="flex items-start gap-3 text-xs text-gray-500 mt-6">
          <input type="checkbox" required className="mt-0.5" />
          I agree to the terms & conditions and understand that
          each botanical print is unique.
        </label>
      </section>

    </div>
  );
}

function InputField({
  label,
  type = "text",
  required = false,
}) {
  return (
    <div>
      <label className="block text-xs mb-2">
        {label}{required && " *"}
      </label>

      <input
        type={type}
        required={required}
        className="w-full border border-gray-300 bg-white p-3 text-sm outline-none focus:border-green-800"
      />
    </div>
  );
}
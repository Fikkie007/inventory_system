import Select, { type SingleValue } from 'react-select'

interface SelectOption {
  value: string
  label: string
}

interface FormSelectProps {
  options: SelectOption[]
  value?: string | null
  onChange: (value: string | null) => void
  placeholder?: string
  error?: string
  isClearable?: boolean
  isSearchable?: boolean
  isLoading?: boolean
  disabled?: boolean
  className?: string
}

/**
 * Form wrapper for react-select with consistent styling
 */
export function FormSelect({
  options,
  value,
  onChange,
  placeholder = 'Pilih...',
  error,
  isClearable = false,
  isSearchable = false,
  isLoading = false,
  disabled = false,
  className = '',
}: FormSelectProps) {
  const selectedOption = options.find((opt) => opt.value === value) ?? null

  const handleChange = (newValue: SingleValue<SelectOption>) => {
    onChange(newValue?.value ?? null)
  }

  return (
    <div className={className}>
      <Select
        options={options}
        value={selectedOption}
        onChange={handleChange}
        placeholder={placeholder}
        isClearable={isClearable}
        isSearchable={isSearchable}
        isLoading={isLoading}
        isDisabled={disabled}
        noOptionsMessage={() => 'Tidak ada pilihan'}
        loadingMessage={() => 'Memuat...'}
        styles={{
          control: (base, state) => ({
            ...base,
            minHeight: '42px',
            borderColor: error ? '#ef4444' : state.isFocused ? '#3b82f6' : '#d1d5db',
            boxShadow: state.isFocused ? '0 0 0 2px rgba(59, 130, 246, 0.5)' : 'none',
            '&:hover': {
              borderColor: error ? '#ef4444' : state.isFocused ? '#3b82f6' : '#9ca3af',
            },
          }),
          placeholder: (base) => ({
            ...base,
            color: '#9ca3af',
          }),
          option: (base, state) => ({
            ...base,
            backgroundColor: state.isSelected
              ? '#3b82f6'
              : state.isFocused
              ? '#eff6ff'
              : 'transparent',
            color: state.isSelected ? '#ffffff' : '#1f2937',
            '&:active': {
              backgroundColor: '#3b82f6',
              color: '#ffffff',
            },
          }),
          menu: (base) => ({
            ...base,
            zIndex: 50,
          }),
          clearIndicator: (base) => ({
            ...base,
            cursor: 'pointer',
          }),
          dropdownIndicator: (base) => ({
            ...base,
            cursor: 'pointer',
          }),
        }}
      />
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  )
}

export default FormSelect
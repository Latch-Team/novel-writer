import { useSelector, useDispatch } from 'react-redux'
import { selectModel, setModel, MODEL_OPTIONS } from '../store/settingsSlice'

export default function ModelSelector() {
  const dispatch = useDispatch()
  const model = useSelector(selectModel)

  return (
    <select
      className="model-selector"
      value={model}
      onChange={(e) => dispatch(setModel(e.target.value))}
    >
      {MODEL_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label} — {opt.description}
        </option>
      ))}
    </select>
  )
}

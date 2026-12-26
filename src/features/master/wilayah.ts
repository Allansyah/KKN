export const rwOptions = Array.from({ length: 9 }, (_, index) => {
  const rw = index + 1
  return { value: String(rw).padStart(2, "0"), label: `RW ${rw}` }
})

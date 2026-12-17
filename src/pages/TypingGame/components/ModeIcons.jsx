const Icon = ({ children }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{children}</svg>
);

export const MODE_ICONS = {
  time: (
    <Icon>
      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.200 13.600-1.200 1.500-4-3.100V6h2v7z" />
    </Icon>
  ),
  words: (
    <Icon>
      <path d="M9.500 3h5L21 21h-4l-1.300-4H8.300L7 21H3zm-0.100 10.500h5.200L12 6.200z" />
    </Icon>
  ),
  custom: (
    <Icon>
      <path d="M22.700 19l-9.100-9.100c.900-2.300.400-5-1.500-6.900-2-2-5-2.400-7.400-1.300L9 6 6 9 1.600 4.700C.400 7.100.900 10.100 2.900 12.100c1.900 1.900 4.600 2.400 6.900 1.500l9.100 9.100c.400.400 1 .400 1.400 0l2.300-2.300c.500-.400.500-1.100.1-1.400z" />
    </Icon>
  ),
};

import { Text, TextInput } from 'react-native';

// Force allowFontScaling to false globally by patching the render method,
// since defaultProps no longer works reliably on RN's New Architecture.
const TextRender = Text.render;
Text.render = function (...args) {
  const origin = TextRender.call(this, ...args);
  return {
    ...origin,
    props: {
      ...origin.props,
      allowFontScaling: false,
    },
  };
};

const TextInputRender = TextInput.render;
TextInput.render = function (...args) {
  const origin = TextInputRender.call(this, ...args);
  return {
    ...origin,
    props: {
      ...origin.props,
      allowFontScaling: false,
    },
  };
};
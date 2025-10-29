import React, { forwardRef } from 'react';
import { View } from 'react-native';

export const Commands = {
    setPage: (ref, page) => {
        if (ref && ref.current && typeof ref.current._setPage === 'function') {
            ref.current._setPage(page, true);
        }
    },
    setPageWithoutAnimation: (ref, page) => {
        if (ref && ref.current && typeof ref.current._setPage === 'function') {
            ref.current._setPage(page, false);
        }
    },
    setScrollEnabledImperatively: (ref, enabled) => {
        if (ref && ref.current && typeof ref.current._setScrollEnabled === 'function') {
            ref.current._setScrollEnabled(enabled);
        }
    },
};

function PagerViewNativeComponentWeb(props, ref) {
    return React.createElement(View, { ...props, ref });
}

export default forwardRef(PagerViewNativeComponentWeb);

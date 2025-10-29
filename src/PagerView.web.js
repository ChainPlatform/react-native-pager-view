import React from 'react';
import {
    Animated,
    StyleSheet,
    View,
    PanResponder,
    Easing,
    Keyboard,
    I18nManager,
} from 'react-native';
import { Commands as PagerViewNativeCommands } from './PagerViewNativeComponent.web';

class PagerView extends React.Component {
    constructor(props) {
        super(props);

        this.state = {
            page: props.initialPage || 0,
            containerWidth: 0,
            containerHeight: 0,
        };

        // === Config ===
        this.orientation = props.orientation || 'horizontal';
        this.scrollEnabled = props.scrollEnabled !== false;
        this.pageCount = React.Children.count(props.children);
        this.pageMargin = props.pageMargin || 0;
        this.layoutDirection =
            props.layoutDirection || (I18nManager.getConstants().isRTL ? 'rtl' : 'ltr');
        this.keyboardDismissMode = props.keyboardDismissMode || 'none';
        this.overScrollMode = props.overScrollMode || 'auto';
        this.offscreenPageLimit = props.offscreenPageLimit || 1;
        this.overdrag = props.overdrag || false;

        this.pageSize = 0;
        this.translate = new Animated.Value(0);
        this.startOffset = 0;

        // === PanResponder setup ===
        this._panResponder = PanResponder.create({
            onStartShouldSetPanResponder: () => this.scrollEnabled,
            onMoveShouldSetPanResponder: () => this.scrollEnabled,

            onPanResponderGrant: () => {
                if (this.keyboardDismissMode === 'on-drag') Keyboard.dismiss();
                this.translate.stopAnimation();
                this.startOffset = this.translate.__getValue();
                this._dispatchScrollState('dragging');
            },

            onPanResponderMove: (_, gesture) => {
                if (!this.scrollEnabled || this.pageSize <= 0) return;

                let delta = this.orientation === 'horizontal' ? gesture.dx : gesture.dy;
                if (this.layoutDirection === 'rtl' && this.orientation === 'horizontal')
                    delta = -delta;

                let offset = this.startOffset + delta;

                const maxOffset = this.overdrag ? this.pageSize * 0.25 : 0;
                const minOffset =
                    -this.pageSize * (this.pageCount - 1) -
                    (this.overdrag ? this.pageSize * 0.25 : 0);

                if (offset > maxOffset) offset = maxOffset;
                if (offset < minOffset) offset = minOffset;

                this.translate.setValue(offset);

                if (this.props.onPageScroll) {
                    const absolute = -offset;
                    const position = Math.floor(absolute / this.pageSize);
                    const offsetRatio = (absolute / this.pageSize) - position;

                    this.props.onPageScroll({
                        nativeEvent: { position, offset: offsetRatio },
                    });
                }
            },

            onPanResponderRelease: (_, gesture) => {
                if (!this.scrollEnabled || this.pageSize <= 0) return;

                this._dispatchScrollState('settling');
                let delta = this.orientation === 'horizontal' ? gesture.dx : gesture.dy;
                if (this.layoutDirection === 'rtl' && this.orientation === 'horizontal')
                    delta = -delta;

                const threshold = this.pageSize / 4;
                let newPage = this.state.page;

                if (delta < -threshold && newPage < this.pageCount - 1) newPage++;
                else if (delta > threshold && newPage > 0) newPage--;

                this._animateToPage(newPage);
            },
        });
    }

    // === Core ===
    _getPageSize() {
        return this.orientation === 'horizontal'
            ? this.state.containerWidth
            : this.state.containerHeight;
    }

    _getInitialOffset(page) {
        return -(page * (this.pageSize + this.pageMargin));
    }

    _dispatchScrollState(state) {
        if (this.props.onPageScrollStateChanged) {
            this.props.onPageScrollStateChanged({
                nativeEvent: { pageScrollState: state },
            });
        }
    }

    _animateToPage = (page) => {
        const target = -page * (this.pageSize + this.pageMargin);
        Animated.timing(this.translate, {
            toValue: target,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
        }).start(() => {
            this.setState({ page });
            this._dispatchScrollState('idle');

            if (this.props.onPageSelected) {
                this.props.onPageSelected({
                    nativeEvent: { position: page },
                });
            }
        });
    };

    // === Public API ===
    setPage = (page) => this._animateToPage(page);

    setPageWithoutAnimation = (page) => {
        this.translate.setValue(-page * (this.pageSize + this.pageMargin));
        this.setState({ page });
        if (this.props.onPageSelected) {
            this.props.onPageSelected({
                nativeEvent: { position: page },
            });
        }
    };

    setScrollEnabled = (enabled) => {
        this.scrollEnabled = enabled;
    };

    // === Lifecycle ===
    componentDidUpdate(prevProps) {
        if (prevProps.orientation !== this.props.orientation) {
            this.orientation = this.props.orientation || 'horizontal';
            this.pageSize = this._getPageSize();
            this.translate.setValue(-this.state.page * (this.pageSize + this.pageMargin));
        }
        if (prevProps.scrollEnabled !== this.props.scrollEnabled) {
            this.scrollEnabled = this.props.scrollEnabled !== false;
        }
    }

    onLayout = (e) => {
        const { width, height } = e.nativeEvent.layout;
        if (!width || !height) return;

        const pageSize =
            this.orientation === 'horizontal' ? width : height;

        this.pageSize = pageSize;
        this.setState({ containerWidth: width, containerHeight: height }, () => {
            this.translate.setValue(
                -this.state.page * (this.pageSize + this.pageMargin)
            );
        });
    };

    render() {
        const { children } = this.props;

        const pageSize = this._getPageSize() || 0;
        const containerStyle =
            this.orientation === 'horizontal'
                ? {
                    flexDirection: 'row',
                    width: (pageSize + this.pageMargin) * this.pageCount,
                }
                : {
                    flexDirection: 'column',
                    height: (pageSize + this.pageMargin) * this.pageCount,
                };

        const transformStyle =
            this.orientation === 'horizontal'
                ? [{ translateX: this.translate }]
                : [{ translateY: this.translate }];

        const pages = React.Children.map(children, (child, i) => {
            const marginStyle =
                this.orientation === 'horizontal'
                    ? { marginRight: i < this.pageCount - 1 ? this.pageMargin : 0 }
                    : { marginBottom: i < this.pageCount - 1 ? this.pageMargin : 0 };

            const sizeStyle =
                this.orientation === 'horizontal'
                    ? { width: pageSize, flexShrink: 0 }
                    : { height: pageSize, flexShrink: 0 };

            return React.createElement(
                View,
                { key: i, style: [sizeStyle, marginStyle] },
                child
            );
        });

        return React.createElement(
            View,
            {
                ...this._panResponder.panHandlers,
                onLayout: this.onLayout,
                style: [styles.container, this.props.style],
            },
            React.createElement(
                Animated.View,
                {
                    style: [
                        styles.animatedContainer,
                        containerStyle,
                        { transform: transformStyle },
                    ],
                },
                pages
            )
        );
    }
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        overflow: 'hidden',
        width: '100%',
        height: '100%',
    },
    animatedContainer: {
        flex: 1,
    },
});

PagerView.Commands = PagerViewNativeCommands;

export default React.forwardRef((props, ref) => {
    const pagerRef = React.useRef(null);

    React.useImperativeHandle(ref, () => ({
        setPage: (i) => pagerRef.current && pagerRef.current.setPage(i),
        setPageWithoutAnimation: (i) =>
            pagerRef.current && pagerRef.current.setPageWithoutAnimation(i),
        setScrollEnabled: (e) =>
            pagerRef.current && pagerRef.current.setScrollEnabled(e),
    }));

    return React.createElement(PagerView, { ...props, ref: pagerRef });
});

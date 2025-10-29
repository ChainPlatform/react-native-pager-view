import React from 'react';
import { Animated, StyleSheet, Dimensions, View } from 'react-native';
import { Commands as PagerViewNativeCommands } from './PagerViewNativeComponent.web';

const { width, height } = Dimensions.get('window');

export class PagerView extends React.Component {
    constructor(props) {
        super(props);

        this.state = { page: props.initialPage || 0 };

        this.scrollX = new Animated.Value(this.state.page * width);
        this.position = new Animated.Value(this.state.page);
        this.offset = new Animated.Value(0);

        this.scrollViewRef = React.createRef();

        this._onScroll = Animated.event(
            [{ nativeEvent: { contentOffset: { x: this.scrollX } } }],
            {
                useNativeDriver: false,
                listener: this._handleScroll.bind(this),
            }
        );
    }

    _handleScroll(e) {
        const { onPageScroll } = this.props;
        const offsetX = e.nativeEvent.contentOffset.x;
        const position = Math.floor(offsetX / width);
        const offset = (offsetX / width) - position;

        this.position.setValue(position);
        this.offset.setValue(offset);

        if (onPageScroll) {
            onPageScroll({
                nativeEvent: { position, offset },
            });
        }
    }

    _onMomentumScrollEnd = (e) => {
        const newPage = Math.round(e.nativeEvent.contentOffset.x / width);
        if (this.props.onPageSelected) {
            this.props.onPageSelected({ nativeEvent: { position: newPage } });
        }
        this.setState({ page: newPage });
    };

    setPage = (page) => {
        if (this.scrollViewRef.current) {
            this.scrollViewRef.current.scrollTo({
                x: page * width,
                animated: true,
            });
        }
    };

    setPageWithoutAnimation = (page) => {
        if (this.scrollViewRef.current) {
            this.scrollViewRef.current.scrollTo({
                x: page * width,
                animated: false,
            });
        }
    };

    setScrollEnabled = (enabled) => {
        if (this.scrollViewRef.current) {
            this.scrollViewRef.current.scrollEnabled = enabled;
        }
    };

    render() {
        const children = React.Children.toArray(this.props.children);

        const pages = children.map((child, i) =>
            React.createElement(
                View,
                {
                    key: i,
                    style: {
                        width,
                        height: '100%',
                        flexShrink: 0,
                        flexGrow: 0,
                    },
                },
                child
            )
        );

        return React.createElement(
            Animated.ScrollView,
            {
                ref: this.scrollViewRef,
                horizontal: true,
                pagingEnabled: true,
                showsHorizontalScrollIndicator: false,
                onScroll: this._onScroll,
                onMomentumScrollEnd: this._onMomentumScrollEnd,
                scrollEventThrottle: 16,
                style: [
                    StyleSheet.absoluteFill,
                    { flex: 1, height: '100%' },
                    this.props.style,
                ],
                contentContainerStyle: {
                    flexGrow: 1,
                    height: '100%',
                },
            },
            pages
        );
    }
}

PagerView.Commands = PagerViewNativeCommands;
